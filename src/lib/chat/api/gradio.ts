import {
  DEFAULT_GENERATION_PARAMS,
  GENERATION_BOUNDS,
  GRADIO_API_URL,
  GRADIO_GENERATE_PATH,
  type GenerationParams,
} from "../config";

export type ApiMessage = { role: "user" | "assistant" | "system"; content: string };

export class ChatApiError extends Error {}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function resolveGenerateEndpoint(baseUrl: string): string {
  const clean = baseUrl.replace(/\/+$/, "");
  return clean.endsWith(GRADIO_GENERATE_PATH) ? clean : `${clean}${GRADIO_GENERATE_PATH}`;
}

function normalizeParams(params?: Partial<GenerationParams>): GenerationParams {
  const merged = { ...DEFAULT_GENERATION_PARAMS, ...params };
  const b = GENERATION_BOUNDS;
  return {
    maxNewTokens: Math.round(clamp(merged.maxNewTokens, b.maxNewTokens.min, b.maxNewTokens.max)),
    temperature: clamp(merged.temperature, b.temperature.min, b.temperature.max),
    topP: clamp(merged.topP, b.topP.min, b.topP.max),
    repetitionPenalty: clamp(merged.repetitionPenalty, b.repetitionPenalty.min, b.repetitionPenalty.max),
  };
}

function extractErrorMessage(rawData: string): string {
  const trimmed = rawData.trim();
  if (!trimmed || trimmed === "null") {
    return "Le serveur a renvoyé une erreur lors de la génération de la réponse.";
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (typeof parsed === "string" && parsed.trim()) return parsed.trim();
    if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      const title = typeof obj.title === "string" ? obj.title.trim() : "";
      const detail =
        (typeof obj.error === "string" && obj.error.trim()) ||
        (typeof obj.message === "string" && obj.message.trim()) ||
        (typeof obj.detail === "string" && obj.detail.trim()) ||
        "";
      if (title && detail && title.toLowerCase() !== "error" && !detail.includes(title)) {
        return `${title} : ${detail}`;
      }
      if (detail) return detail;
      if (title) return title;
    }
  } catch {
    // Erreur non JSON : on renvoie le texte brut.
  }

  return trimmed;
}

function parseOutputText(rawData: string): string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawData);
  } catch {
    throw new ChatApiError("Réponse JSON invalide reçue du flux Gradio.");
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new ChatApiError("Format de réponse inattendu du modèle (tableau JSON attendu).");
  }

  const first = parsed[0];
  if (typeof first === "string") return first;
  if (first == null) return "";
  return String(first);
}

/**
 * Appelle l'API Gradio en 2 étapes :
 * 1. POST /gradio_api/call/generate avec { data: [prompt, max_new_tokens, temperature, top_p, repetition_penalty] }
 *    renvoie { event_id }.
 * 2. GET /gradio_api/call/generate/{event_id} en SSE jusqu'à `event: complete` (réponse dans data[0])
 *    ou `event: error`.
 *
 * Le Space ne prend qu'un prompt : seul le dernier message utilisateur est envoyé.
 */
export async function streamGradio(
  messages: ApiMessage[],
  onToken: (token: string) => void,
  signal?: AbortSignal,
  params?: Partial<GenerationParams>,
): Promise<void> {
  const prompt = [...messages].reverse().find((m) => m.role === "user")?.content.trim() ?? "";
  if (!prompt) {
    throw new ChatApiError("Le prompt utilisateur est vide.");
  }

  const endpoint = resolveGenerateEndpoint(GRADIO_API_URL);
  const { maxNewTokens, temperature, topP, repetitionPenalty } = normalizeParams(params);

  const initResponse = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: [prompt, maxNewTokens, temperature, topP, repetitionPenalty] }),
    signal,
  });

  if (!initResponse.ok) {
    const body = (await initResponse.text()).slice(0, 300).trim();
    throw new ChatApiError(body ? `HTTP ${initResponse.status} : ${body}` : `HTTP ${initResponse.status}`);
  }

  let initJson: unknown;
  try {
    initJson = await initResponse.json();
  } catch {
    throw new ChatApiError("Réponse invalide lors de l'initialisation de la génération.");
  }

  const eventId =
    initJson && typeof initJson === "object" && typeof (initJson as { event_id?: unknown }).event_id === "string"
      ? (initJson as { event_id: string }).event_id.trim()
      : "";
  if (!eventId) {
    throw new ChatApiError("Identifiant d'événement (event_id) manquant dans la réponse du serveur.");
  }

  const streamResponse = await fetch(`${endpoint}/${encodeURIComponent(eventId)}`, {
    method: "GET",
    headers: { Accept: "text/event-stream" },
    signal,
  });

  if (!streamResponse.ok) {
    const body = (await streamResponse.text()).slice(0, 300).trim();
    throw new ChatApiError(body ? `HTTP ${streamResponse.status} : ${body}` : `HTTP ${streamResponse.status}`);
  }
  if (!streamResponse.body) {
    throw new ChatApiError("ReadableStream non supporté par ce navigateur.");
  }

  const reader = streamResponse.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let emitted = "";
  let completed = false;

  // Gradio renvoie le texte complet à chaque événement : on n'émet que la partie nouvelle.
  const emitText = (fullText: string) => {
    if (fullText.startsWith(emitted)) {
      const delta = fullText.slice(emitted.length);
      if (delta) onToken(delta);
    } else if (fullText) {
      onToken(fullText);
    }
    emitted = fullText;
  };

  const processEventBlock = (block: string): boolean => {
    let eventName = "";
    const dataLines: string[] = [];

    for (const rawLine of block.split("\n")) {
      if (!rawLine || rawLine.startsWith(":")) continue;
      if (rawLine.startsWith("event:")) {
        eventName = rawLine.slice(6).trim();
      } else if (rawLine.startsWith("data:")) {
        dataLines.push(rawLine.slice(5).replace(/^ /, ""));
      }
    }

    const data = dataLines.join("\n").trim();
    if (!eventName && !data) return false;

    if (eventName === "error") {
      throw new ChatApiError(extractErrorMessage(data));
    }

    if (eventName === "generating" && data) {
      emitText(parseOutputText(data));
      return false;
    }

    if (eventName === "complete") {
      emitText(parseOutputText(data));
      completed = true;
      return true;
    }

    return false;
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      buffer = buffer.replace(/\r\n/g, "\n").replace(/\r(?!$)/g, "\n");

      let sep: number;
      while ((sep = buffer.indexOf("\n\n")) !== -1) {
        const block = buffer.slice(0, sep);
        buffer = buffer.slice(sep + 2);
        if (processEventBlock(block)) {
          await reader.cancel().catch(() => {});
          return;
        }
      }
    }

    buffer += decoder.decode();
    buffer = buffer.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    for (const block of buffer.split("\n\n")) {
      if (block.trim() && processEventBlock(block)) return;
    }
  } finally {
    reader.releaseLock();
  }

  if (!completed) {
    throw new ChatApiError("Connexion SSE interrompue avant la réception de la réponse complète.");
  }
}
