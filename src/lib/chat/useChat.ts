import { useCallback, useEffect, useRef, useState } from "react";
import { streamGradio } from "./api/gradio";
import { streamSparksLyse } from "./api/sparkslyse";
import { contextBudget, DEFAULT_MODEL_ID, getModel, MAX_TOOL_ROUNDS, MODELS } from "./config";
import { buildContext, toOpenAIMessages } from "./context";
import { deleteConversation, loadConversations, newId, saveConversation, titleFrom } from "./store";
import { runTool, TOOL_SCHEMAS } from "./tools";
import type { ChatMessage, Conversation, ToolRun, ToolStep } from "./types";

export type ChatStrings = {
  emptyReply: string;
  tooManyTools: string;
  unknownTool: string;
  badArgs: string;
};

const MODEL_KEY = "sparkslyse-chat-model";

function initialModelId(): string {
  try {
    const saved = localStorage.getItem(MODEL_KEY);
    if (saved && MODELS.some((m) => m.id === saved && m.available)) return saved;
  } catch {}
  return DEFAULT_MODEL_ID;
}

const byUpdate = (a: Conversation, b: Conversation) => b.updatedAt - a.updatedAt;

export function useChat(strings: ChatStrings) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [modelId, setModelIdState] = useState(initialModelId);
  const abortRef = useRef<AbortController | null>(null);
  const convRef = useRef(conversations);
  convRef.current = conversations;
  const stringsRef = useRef(strings);
  stringsRef.current = strings;

  // Dernière version enregistrée de chaque conversation, pour ne réécrire que ce qui a changé.
  const savedRef = useRef(new Map<string, Conversation>());

  useEffect(() => {
    loadConversations()
      .then((list) => {
        list.forEach((c) => savedRef.current.set(c.id, c));
        // Fusionne : une conversation commencée avant la fin du chargement est gardée.
        setConversations((current) => {
          const ids = new Set(current.map((c) => c.id));
          return [...current, ...list.filter((c) => !ids.has(c.id))].sort(byUpdate);
        });
      })
      .catch((error) => console.error("Chat history unavailable:", error))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (streaming) return;
    for (const c of conversations) {
      if (savedRef.current.get(c.id) !== c) {
        savedRef.current.set(c.id, c);
        void saveConversation(c).catch((error) => console.error("Chat history not saved:", error));
      }
    }
  }, [conversations, streaming]);

  const active = conversations.find((c) => c.id === activeId) ?? null;

  const update = useCallback((id: string, fn: (c: Conversation) => Conversation) => {
    setConversations((list) => list.map((c) => (c.id === id ? fn(c) : c)).sort(byUpdate));
  }, []);

  /** Ajoute une réponse vide de l'assistant et la remplit avec le flux du serveur. */
  const generate = useCallback(
    async (conv: Conversation, history: ChatMessage[]) => {
      const assistant: ChatMessage = { id: newId(), role: "assistant", content: "", createdAt: Date.now() };
      const next = { ...conv, messages: [...history, assistant], updatedAt: Date.now() };
      setConversations((list) => {
        const exists = list.some((c) => c.id === conv.id);
        const merged = exists ? list.map((c) => (c.id === conv.id ? next : c)) : [next, ...list];
        return merged.sort(byUpdate);
      });

      const controller = new AbortController();
      abortRef.current = controller;
      setStreaming(true);

      const setAssistant = (fn: (m: ChatMessage) => ChatMessage) =>
        update(conv.id, (c) => ({
          ...c,
          messages: c.messages.map((m) => (m.id === assistant.id ? fn(m) : m)),
        }));

      const model = getModel(conv.modelId);
      const text = stringsRef.current;

      try {
        if (model.provider === "gradio") {
          const budget = contextBudget(model) ?? Infinity;
          const { messages } = buildContext(history, budget);
          let received = "";
          await streamGradio(
            messages,
            (token) => {
              received += token;
              setAssistant((m) => ({ ...m, content: m.content + token }));
            },
            controller.signal,
          );
          if (!received.trim()) setAssistant((m) => ({ ...m, content: "", error: text.emptyReply }));
          return;
        }

        // API SparksLyse : jusqu'à MAX_TOOL_ROUNDS tours d'appels d'outils, puis la réponse finale.
        const steps: ToolStep[] = [];
        const publish = (content: string) =>
          setAssistant((m) => ({
            ...m,
            content,
            steps: steps.length ? steps.map((s) => ({ ...s, tools: [...s.tools] })) : undefined,
          }));

        for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
          const draft: ChatMessage = { ...assistant, steps };
          let streamed = "";
          const result = await streamSparksLyse(
            toOpenAIMessages([...history, draft]),
            (token) => {
              streamed += token;
              publish(streamed);
            },
            { tools: model.tools && round < MAX_TOOL_ROUNDS ? TOOL_SCHEMAS : undefined, signal: controller.signal },
          );

          if (result.toolCalls.length === 0) {
            if (result.content.trim()) publish(result.content);
            else setAssistant((m) => ({ ...m, content: "", error: text.emptyReply }));
            return;
          }

          const step: ToolStep = {
            content: result.content,
            tools: result.toolCalls.map<ToolRun>((call) => ({
              id: call.id,
              name: call.function.name,
              args: call.function.arguments,
              status: "running",
            })),
          };
          steps.push(step);
          publish("");

          for (const [i, tool] of step.tools.entries()) {
            if (controller.signal.aborted) return;
            const outcome = await runTool(tool, text);
            step.tools[i] = { ...tool, ...outcome };
            publish("");
          }
        }

        setAssistant((m) => ({ ...m, error: text.tooManyTools }));
      } catch (err) {
        if (!controller.signal.aborted) {
          setAssistant((m) => ({ ...m, error: err instanceof Error ? err.message : String(err) }));
        }
      } finally {
        abortRef.current = null;
        setStreaming(false);
      }
    },
    [update],
  );

  const send = useCallback(
    (raw: string) => {
      const content = raw.trim();
      if (!content || streaming) return;
      const user: ChatMessage = { id: newId(), role: "user", content, createdAt: Date.now() };
      let conv = convRef.current.find((c) => c.id === activeId);
      if (!conv) {
        conv = {
          id: newId(),
          title: titleFrom(content),
          modelId,
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        setActiveId(conv.id);
      }
      void generate(conv, [...conv.messages, user]);
    },
    [activeId, generate, modelId, streaming],
  );

  const regenerate = useCallback(() => {
    if (!active || streaming) return;
    const msgs = [...active.messages];
    while (msgs.length && msgs[msgs.length - 1].role === "assistant") msgs.pop();
    if (msgs.length) void generate(active, msgs);
  }, [active, generate, streaming]);

  const editAndResend = useCallback(
    (messageId: string, raw: string) => {
      if (!active || streaming || !raw.trim()) return;
      const idx = active.messages.findIndex((m) => m.id === messageId);
      if (idx === -1) return;
      const edited = { ...active.messages[idx], content: raw.trim() };
      void generate(active, [...active.messages.slice(0, idx), edited]);
    },
    [active, generate, streaming],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const setModelId = useCallback((id: string) => {
    setModelIdState(id);
    try {
      localStorage.setItem(MODEL_KEY, id);
    } catch {}
  }, []);

  const newChat = useCallback(() => {
    if (streaming) stop();
    setActiveId(null);
  }, [stop, streaming]);

  const select = useCallback(
    (id: string) => {
      if (streaming) stop();
      setActiveId(id);
      const c = convRef.current.find((x) => x.id === id);
      if (c) setModelIdState(c.modelId);
    },
    [stop, streaming],
  );

  const rename = useCallback(
    (id: string, title: string) => {
      if (!title.trim()) return;
      update(id, (c) => ({ ...c, title: title.trim() }));
    },
    [update],
  );

  const remove = useCallback(
    (id: string) => {
      if (id === activeId) newChat();
      setConversations((list) => list.filter((c) => c.id !== id));
      savedRef.current.delete(id);
      void deleteConversation(id);
    },
    [activeId, newChat],
  );

  const removeAll = useCallback(() => {
    newChat();
    const ids = convRef.current.map((c) => c.id);
    setConversations([]);
    savedRef.current.clear();
    ids.forEach((id) => void deleteConversation(id));
  }, [newChat]);

  return {
    conversations,
    loaded,
    active,
    streaming,
    modelId,
    setModelId,
    send,
    regenerate,
    editAndResend,
    stop,
    newChat,
    select,
    rename,
    remove,
    removeAll,
  };
}
