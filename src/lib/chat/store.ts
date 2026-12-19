import { createStore, del, entries, set } from "idb-keyval";
import type { Conversation } from "./types";

const store = createStore("sparkslyse-chat", "conversations");

export async function loadConversations(): Promise<Conversation[]> {
  const all = await entries<string, Conversation>(store);
  return all.map(([, c]) => c).sort((a, b) => b.updatedAt - a.updatedAt);
}

export const saveConversation = (c: Conversation) => set(c.id, c, store);
export const deleteConversation = (id: string) => del(id, store);

export const newId = () => crypto.randomUUID();

export function titleFrom(text: string): string {
  const line = text.trim().split("\n")[0];
  return line.length > 48 ? line.slice(0, 47) + "…" : line;
}
