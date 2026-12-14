import { toolSchemas } from './tools.ts';

export const API_URL = 'https://marvideo.fr/lyseai-api/chat.php';

export type Role = 'user' | 'assistant' | 'system' | 'tool';

export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export interface Message {
  role: Role;
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
}

export interface ChatResult {
  content: string;
  toolCalls: ToolCall[];
  finishReason: string | null;
}

/** Appel SSE (ou JSON si le serveur ne streame pas), avec reconstitution des tool_calls. */
export async function streamChatAPI(
  messages: Message[],
  onText: (text: string) => void,
  withTools: boolean,
): Promise<ChatResult> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify({ messages, stream: true, ...(withTools ? { tools: toolSchemas } : {}) }),
  });

  if (!response.ok) throw new Error(`API ${response.status}: ${await response.text()}`);

  let content = '';
  let finishReason: string | null = null;
  // Les tool_calls arrivent par index (en un seul morceau avec serve_openai_server.py,
  // mais on gère aussi le format OpenAI incrémental via Open WebUI).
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

    const token = delta.content ?? json?.message?.content ?? json?.content ?? '';
    if (typeof token === 'string' && token) {
      content += token;
      onText(token);
    }

    if (Array.isArray(delta.tool_calls)) {
      delta.tool_calls.forEach((tc: any, position: number) => {
        const index = typeof tc?.index === 'number' ? tc.index : position;
        const current = calls.get(index) ?? { id: '', type: 'function' as const, function: { name: '', arguments: '' } };

        if (tc?.id) current.id = tc.id;
        if (tc?.function?.name) current.function.name = tc.function.name;
        if (typeof tc?.function?.arguments === 'string') {
          current.function.arguments += tc.function.arguments;
        } else if (tc?.function?.arguments && typeof tc.function.arguments === 'object') {
          current.function.arguments = JSON.stringify(tc.function.arguments);
        }

        calls.set(index, current);
      });
    }

    if (choice?.finish_reason) finishReason = choice.finish_reason;
  };

  const handleEvent = (event: string): void => {
    for (const line of event.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const data = trimmed.slice(5).trim();
      if (data && data !== '[DONE]') handleData(data);
    }
  };

  if ((response.headers.get('content-type') ?? '').includes('application/json')) {
    // chat.php a répondu sans streaming : une seule réponse JSON complète.
    handleData(await response.text());
  } else {
    if (!response.body) throw new Error('The browser does not support ReadableStream.');

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      const events = buffer.split('\n\n');
      buffer = events.pop() ?? '';
      for (const event of events) handleEvent(event);
    }

    buffer += decoder.decode();
    handleEvent(buffer.replace(/\r\n/g, '\n'));
  }

  const toolCalls = [...calls.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, call]) => call)
    .filter((call) => call.function.name)
    .map((call) => ({
      ...call,
      id: call.id || `call_${crypto.randomUUID().replaceAll('-', '').slice(0, 12)}`,
      function: { ...call.function, arguments: call.function.arguments || '{}' },
    }));

  return { content, toolCalls, finishReason };
}

export function stringify(value: unknown, pretty = false): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, pretty ? 2 : undefined) ?? String(value);
  } catch {
    return String(value);
  }
}

export const truncate = (value: string, max: number) => (value.length > max ? `${value.slice(0, max)}…` : value);

/** Échappe le HTML puis rend **gras** et les retours à la ligne. */
export function renderText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}
