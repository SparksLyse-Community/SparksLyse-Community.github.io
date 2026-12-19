export interface Env {
  /** Token Hugging Face stocké en secret Cloudflare (`wrangler secret put HF_TOKEN`). */
  HF_TOKEN?: string;
  /** URL de base du Space Hugging Face Gradio. */
  HF_SPACE_URL?: string;
  /** Origines CORS autorisées, séparées par des virgules. */
  ALLOWED_ORIGINS?: string;
}

const DEFAULT_HF_SPACE_URL = "https://electrolynx-sparkslyse-320m.hf.space";
const DEFAULT_ALLOWED_ORIGINS = [
  "https://sparkslyse.tech",
  "https://sparkslyse-community.github.io",
  "http://localhost:4321",
  "http://127.0.0.1:4321",
];

const GENERATE_PREFIX = "/gradio_api/call/generate";
const EVENT_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const MAX_PROMPT_LENGTH = 8_000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseAllowedOrigins(env: Env): string[] {
  if (!env.ALLOWED_ORIGINS?.trim()) return DEFAULT_ALLOWED_ORIGINS;
  return env.ALLOWED_ORIGINS.split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function corsHeaders(origin: string | null, allowed: string[]): Record<string, string> | null {
  if (!origin) return {};
  const normalized = origin.replace(/\/+$/, "");
  if (!allowed.includes("*") && !allowed.includes(normalized)) {
    return null;
  }
  return {
    "Access-Control-Allow-Origin": allowed.includes("*") ? "*" : origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function authHeaders(env: Env): Record<string, string> {
  const token = (env.HF_TOKEN ?? "").trim();
  if (!token) return {};
  const value = /^Bearer\s+/i.test(token) ? token : `Bearer ${token}`;
  return { Authorization: value };
}

function jsonResponse(body: unknown, status: number, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

function normalizePath(pathname: string): string {
  // Accepte à la fois `/gradio_api/call/generate` et `/api/gradio_api/call/generate`.
  return pathname.startsWith("/api/") ? pathname.slice(4) : pathname;
}

function sanitizePayload(raw: unknown): { data: [string, number, number, number, number] } | string {
  if (!raw || typeof raw !== "object" || !Array.isArray((raw as { data?: unknown }).data)) {
    return "Corps JSON invalide : tableau `data` attendu.";
  }

  const [rawPrompt, rawMaxTokens = 128, rawTemp = 0.5, rawTopP = 0.9, rawRepPenalty = 1.15] = (
    raw as { data: unknown[] }
  ).data;

  if (typeof rawPrompt !== "string" || !rawPrompt.trim()) {
    return "Le prompt (data[0]) doit être une chaîne non vide.";
  }
  if (rawPrompt.length > MAX_PROMPT_LENGTH) {
    return `Le prompt dépasse la limite de ${MAX_PROMPT_LENGTH} caractères.`;
  }

  const maxNewTokens = Math.round(clamp(Number(rawMaxTokens) || 128, 16, 256));
  const temperature = clamp(Number.isFinite(Number(rawTemp)) ? Number(rawTemp) : 0.5, 0.0, 1.0);
  const topP = clamp(Number.isFinite(Number(rawTopP)) ? Number(rawTopP) : 0.9, 0.1, 1.0);
  const repetitionPenalty = clamp(Number.isFinite(Number(rawRepPenalty)) ? Number(rawRepPenalty) : 1.15, 1.0, 1.5);

  return {
    data: [rawPrompt, maxNewTokens, temperature, topP, repetitionPenalty],
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = normalizePath(url.pathname).replace(/\/+$/, "") || "/";
    const allowedOrigins = parseAllowedOrigins(env);
    const cors = corsHeaders(request.headers.get("Origin"), allowedOrigins);

    if (cors === null) {
      return jsonResponse({ error: "Origine non autorisée." }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method === "GET" && path === "/health") {
      return jsonResponse({ ok: true, authenticated: Boolean(env.HF_TOKEN?.trim()) }, 200, cors);
    }

    const upstreamBase = (env.HF_SPACE_URL || DEFAULT_HF_SPACE_URL).replace(/\/+$/, "");

    // Étape 1 : POST /gradio_api/call/generate
    if (request.method === "POST" && path === GENERATE_PREFIX) {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: "Corps JSON invalide." }, 400, cors);
      }

      const sanitized = sanitizePayload(body);
      if (typeof sanitized === "string") {
        return jsonResponse({ error: sanitized }, 400, cors);
      }

      const upstreamRes = await fetch(`${upstreamBase}${GENERATE_PREFIX}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(env),
        },
        body: JSON.stringify(sanitized),
      });

      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        headers: {
          "Content-Type": upstreamRes.headers.get("Content-Type") ?? "application/json",
          ...cors,
        },
      });
    }

    // Étape 2 : GET /gradio_api/call/generate/:event_id (flux SSE)
    if (request.method === "GET" && path.startsWith(`${GENERATE_PREFIX}/`)) {
      const eventId = path.slice(GENERATE_PREFIX.length + 1);
      if (!EVENT_ID_RE.test(eventId)) {
        return jsonResponse({ error: "Identifiant event_id invalide." }, 400, cors);
      }

      const upstreamRes = await fetch(`${upstreamBase}${GENERATE_PREFIX}/${encodeURIComponent(eventId)}`, {
        method: "GET",
        headers: {
          Accept: "text/event-stream",
          ...authHeaders(env),
        },
      });

      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        headers: {
          "Content-Type": upstreamRes.headers.get("Content-Type") ?? "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          ...cors,
        },
      });
    }

    return jsonResponse({ error: "Route introuvable." }, 404, cors);
  },
};
