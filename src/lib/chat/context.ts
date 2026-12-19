import type { ApiMessage } from "./api/gradio";
import type { OpenAIMessage } from "./api/sparkslyse";
import type { ChatMessage } from "./types";

/** Estimation grossière : ~4 caractères par token, +4 tokens de balisage par message. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4) + 4;
}

export type ContextWindow = {
  messages: ApiMessage[];
  usedTokens: number;
  budget: number;
  /** Nombre de messages de l'historique laissés de côté. */
  dropped: number;
};

const usable = (history: ChatMessage[]) => history.filter((m) => !m.error && m.content.trim());

/**
 * Garde les messages les plus récents qui tiennent dans le budget.
 * Le dernier message (la question en cours) est toujours envoyé.
 */
export function buildContext(history: ChatMessage[], budget: number): ContextWindow {
  const list = usable(history);
  const picked: ApiMessage[] = [];
  let used = 0;
  for (let i = list.length - 1; i >= 0; i--) {
    const cost = estimateTokens(list[i].content);
    if (picked.length > 0 && used + cost > budget) break;
    picked.unshift({ role: list[i].role, content: list[i].content });
    used += cost;
  }
  return { messages: picked, usedTokens: used, budget, dropped: list.length - picked.length };
}

/** Déplie l'historique au format OpenAI, avec les appels d'outils et leurs résultats. */
export function toOpenAIMessages(history: ChatMessage[]): OpenAIMessage[] {
  const out: OpenAIMessage[] = [];
  for (const m of history) {
    if (m.role === "user") {
      if (m.content.trim()) out.push({ role: "user", content: m.content });
      continue;
    }
    if (m.error) continue;
    for (const step of m.steps ?? []) {
      const done = step.tools.filter((t) => t.status !== "running");
      if (!done.length) continue;
      out.push({
        role: "assistant",
        content: step.content || null,
        tool_calls: done.map((t) => ({ id: t.id, type: "function", function: { name: t.name, arguments: t.args } })),
      });
      for (const t of done) {
        out.push({ role: "tool", tool_call_id: t.id, name: t.name, content: t.output ?? "" });
      }
    }
    if (m.content.trim()) out.push({ role: "assistant", content: m.content });
  }
  return out;
}
