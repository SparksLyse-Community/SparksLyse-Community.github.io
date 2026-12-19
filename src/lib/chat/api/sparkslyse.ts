import { SPARKSLYSE_API_URL } from "../config";
import { ChatApiError } from "./gradio";

export type ToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

/** Message au format OpenAI, tel que l'API SparksLyse l'attend. */
export type OpenAIMessage = {
  role: "user" | "assistant" | "system" | "tool";
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
};

export type ChatResult = {
  content: string;
  toolCalls: ToolCall[];
  finishReason: string | null;
};

/**
 * Envoie l'historique à l'API SparksLyse et lit la réponse en SSE (ou en JSON).
 * Les appels d'outils arrivent morceau par morceau et sont réassemblés par index.
 */
export async function streamSparksLyse(
  messages: OpenAIMessage[],
  onText: (text: string) => void,
  options: { tools?: unknown[]; signal?: AbortSignal } = {},
): Promise<ChatResult> {
  const response = await fetch(SPARKSLYSE_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({
      messages,
      stream: true,
      ...(options.tools?.length ? { tools: options.tools } : {}),
    }),
    signal: options.signal,
  });

  if (!response.ok) {
    const body = (await response.text()).slice(0, 300).trim();
    throw new ChatApiError(body ? `HTTP ${response.status} : ${body}` : `HTTP ${response.status}`);
  }

  let content = "";
  let finishReason: string | null = null;
  const calls = new Map<number, ToolCall>();

  const handleData = (data: string): void => {
    let json: any;
    try {
      json = JSON.parse(data);
    } catch {
      return;
    }

    const choice = json?.choices?.[0];
    const delta = choice?.delta ?? choice?.message ?? {};

    const token = delta.content ?? json?.message?.content ?? json?.content ?? "";
    if (typeof token === "string" && token) {
      content += token;
      onText(token);
    }

    if (Array.isArray(delta.tool_calls)) {
      delta.tool_calls.forEach((tc: any, position: number) => {
        const index = typeof tc?.index === "number" ? tc.index : position;
        const current = calls.get(index) ?? {
          id: "",
          type: "function" as const,
          function: { name: "", arguments: "" },
        };

        if (tc?.id) current.id = tc.id;
        if (tc?.function?.name) current.function.name = tc.function.name;
        if (typeof tc?.function?.arguments === "string") {
          current.function.arguments += tc.function.arguments;
        } else if (tc?.function?.arguments && typeof tc.function.arguments === "object") {
          current.function.arguments = JSON.stringify(tc.function.arguments);
        }

        calls.set(index, current);
      });
    }

    if (choice?.finish_reason) finishReason = choice.finish_reason;
  };

  const handleEvent = (event: string): void => {
    for (const line of event.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      handleData(data);
    }
  };

  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    handleData(await response.text());
  } else {
    if (!response.body) throw new ChatApiError("ReadableStream non supporté par ce navigateur.");

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const event of events) handleEvent(event);
      }
      buffer += decoder.decode();
      handleEvent(buffer.replace(/\r\n/g, "\n"));
    } finally {
      reader.releaseLock();
    }
  }

  const toolCalls = [...calls.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, call]) => call)
    .filter((call) => call.function.name)
    .map((call) => ({
      ...call,
      id: call.id || `call_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`,
      function: { ...call.function, arguments: call.function.arguments || "{}" },
    }));

  return { content, toolCalls, finishReason };
}
