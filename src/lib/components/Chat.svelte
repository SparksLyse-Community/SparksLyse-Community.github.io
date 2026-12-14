<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { replaceState } from '$app/navigation';
  import type { Snippet } from 'svelte';
  import { Callout, Papicon } from '@kotbo/ui';
  import { useTranslations, type Lang } from '#lib/i18n.ts';
  import { renderText, streamChatAPI, stringify, truncate, type Message, type ToolCall } from '#lib/chat/api.ts';
  import { TOOLS } from '#lib/chat/tools.ts';
  import ToolCard from './ToolCard.svelte';

  let { lang, intro, started = $bindable(false) }: { lang: Lang; intro?: Snippet; started?: boolean } = $props();
  const t = $derived(useTranslations(lang));

  /** Nombre max d'allers-retours outil → modèle pour une même question. */
  const MAX_TOOL_ROUNDS = 3;
  /** Le contexte du modèle est court : on tronque ce qu'on lui renvoie. */
  const MAX_RESULT_FOR_MODEL = 400;
  const MAX_RESULT_DISPLAY = 4000;

  const UI = {
    fr: { using: 'Outil', args: 'Arguments', result: 'Résultat', empty: '(réponse vide)', tooMany: 'Trop d’appels d’outils consécutifs.', unknownTool: 'Outil inconnu', badArgs: 'Arguments invalides (JSON attendu)' },
    en: { using: 'Tool', args: 'Arguments', result: 'Result', empty: '(empty reply)', tooMany: 'Too many consecutive tool calls.', unknownTool: 'Unknown tool', badArgs: 'Invalid arguments (JSON expected)' },
  } as const;
  const ui = $derived(UI[lang]);

  type Item =
    | { id: number; kind: 'user' | 'system' | 'error'; text: string }
    | { id: number; kind: 'assistant'; text: string; pending: boolean }
    | { id: number; kind: 'tool'; name: string; status: 'running' | 'done' | 'error'; args: string; preview: string; result: string };

  let items = $state<Item[]>([]);
  let conversation: Message[] = [];
  let draft = $state('');
  let sending = $state(false);
  let nextId = 0;

  let input: HTMLTextAreaElement;
  let end = $state<HTMLDivElement>();

  $effect(() => {
    started = items.length > 0;
  });
  const examples = $derived([
    { label: t('hero.try1'), prompt: t('index.heroExamples.prompt1') },
    { label: t('hero.try2'), prompt: t('index.heroExamples.prompt2') },
    { label: t('hero.try3'), prompt: t('index.heroExamples.prompt3') },
    { label: t('hero.try4'), prompt: t('index.heroExamples.prompt4') },
  ]);

  /** Ajoute un élément et renvoie sa version réactive, pour pouvoir la modifier pendant le streaming. */
  type Note = Extract<Item, { kind: 'user' | 'system' | 'error' }>;

  function add<T extends Item = Note>(item: Omit<T, 'id'>): T {
    items.push({ ...item, id: nextId++ } as unknown as Item);
    return items[items.length - 1] as T;
  }

  /** Suit la fin de la conversation tant que l'utilisateur ne remonte pas lire plus haut. */
  async function follow(update: () => void) {
    const atEnd = end ? end.getBoundingClientRect().top < innerHeight + 80 : true;
    update();
    await tick();
    if (atEnd) end?.scrollIntoView({ block: 'end' });
  }

  function parseArguments(raw: string): Record<string, unknown> {
    const text = raw.trim();
    if (!text) return {};
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(ui.badArgs);
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(ui.badArgs);
    return parsed as Record<string, unknown>;
  }

  const previewOf = (args: unknown) =>
    truncate((args && typeof args === 'object' ? Object.values(args) : [args]).map((v) => stringify(v)).join(', '), 48);

  /** Exécute un appel d'outil, met à jour sa carte et renvoie le contenu du message `tool`. */
  async function executeToolCall(call: ToolCall): Promise<string> {
    const card = add<Extract<Item, { kind: 'tool' }>>({
      kind: 'tool',
      name: call.function.name,
      status: 'running',
      args: call.function.arguments,
      preview: previewOf(call.function.arguments),
      result: '',
    });
    await follow(() => {});

    try {
      const args = parseArguments(call.function.arguments);
      card.args = stringify(args, true);
      card.preview = previewOf(args);

      const tool = TOOLS[call.function.name];
      if (!tool) throw new Error(`${ui.unknownTool} : ${call.function.name}`);

      const result = await tool.run(args);
      card.status = 'done';
      card.result = truncate(stringify(result, true), MAX_RESULT_DISPLAY);
      return truncate(stringify(result), MAX_RESULT_FOR_MODEL);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      card.status = 'error';
      card.result = stringify({ error: message }, true);
      return JSON.stringify({ error: message });
    } finally {
      await follow(() => {});
    }
  }

  /** Boucle de conversation : modèle → outils → modèle. */
  async function runConversation() {
    for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
      const bubble = add<Extract<Item, { kind: 'assistant' }>>({ kind: 'assistant', text: '', pending: true });
      await follow(() => {});

      let result;
      try {
        result = await streamChatAPI(
          conversation,
          (chunk) =>
            follow(() => {
              bubble.pending = false;
              bubble.text += chunk;
            }),
          round < MAX_TOOL_ROUNDS,
        );
      } catch (error) {
        items.splice(items.indexOf(bubble), 1);
        throw error;
      }
      bubble.pending = false;

      if (result.toolCalls.length === 0) {
        if (result.content.trim()) {
          bubble.text = result.content;
          conversation.push({ role: 'assistant', content: result.content });
        } else {
          bubble.text = ui.empty;
        }
        return;
      }

      // Le modèle demande des outils : on garde le texte éventuel, sinon on retire la bulle vide.
      if (!result.content.trim()) items.splice(items.indexOf(bubble), 1);
      conversation.push({ role: 'assistant', content: result.content || null, tool_calls: result.toolCalls });

      for (const call of result.toolCalls) {
        const output = await executeToolCall(call);
        conversation.push({ role: 'tool', tool_call_id: call.id, name: call.function.name, content: output });
      }
    }

    add({ kind: 'system', text: ui.tooMany });
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || sending) return;

    sending = true;
    draft = '';
    conversation.push({ role: 'user', content });
    await follow(() => add<Note>({ kind: 'user', text: content }));

    try {
      await runConversation();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unknown error has occurred.';
      await follow(() => add<Note>({ kind: 'error', text: `${t('apiError')} : ${message}` }));
    } finally {
      sending = false;
      input?.focus();
    }
  }

  function reset() {
    items = [];
    conversation = [];
    input?.focus();
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    send(draft);
  }

  // Hauteur du champ qui suit le texte, jusqu'à 10 lignes environ.
  $effect(() => {
    draft;
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 220)}px`;
  });

  onMount(() => {
    // Lien partagé : /fr/chat/?q=… envoie directement la question.
    const query = new URLSearchParams(location.search).get('q');
    if (query) {
      replaceState(location.pathname, {});
      send(query);
    }
  });
</script>

<section class="chat" class:started aria-label={t('chat.log')}>
  {#if !started}
    {@render intro?.()}
  {:else}
    <div class="log" role="log" aria-live="polite" aria-relevant="additions text">
      {#each items as item (item.id)}
        {#if item.kind === 'user'}
          <div class="msg user"><span class="sr-only">{t('chat.you')} :</span>{item.text}</div>
        {:else if item.kind === 'assistant'}
          <div class="msg assistant" class:pending={item.pending}>
            <img src="/sparkslyse-mark.svg" alt="SparksLyse" width="36" height="36" />
            <!-- renderText échappe le HTML avant de produire <strong> et <br>. -->
            <p>{@html renderText(item.text)}</p>
          </div>
        {:else if item.kind === 'tool'}
          <ToolCard status={item.status} title="{ui.using} · {TOOLS[item.name]?.label[lang] ?? item.name}" preview={item.preview}>
            <span class="tool-label">{ui.args}</span>
            <pre>{item.args}</pre>
            {#if item.status !== 'running'}
              <span class="tool-label">{ui.result}</span>
              <pre class:failed={item.status === 'error'}>{item.result}</pre>
            {/if}
          </ToolCard>
        {:else if item.kind === 'error'}
          <Callout variant="danger">{item.text}</Callout>
        {:else}
          <p class="msg system muted small">{item.text}</p>
        {/if}
      {/each}
    </div>
    <div class="end" bind:this={end}></div>
  {/if}

  <div class="dock">
    <form
      class="composer section-card"
      onsubmit={(e) => {
        e.preventDefault();
        send(draft);
      }}
    >
      <label class="sr-only" for="prompt">{t('chat.promptLabel')}</label>
      <textarea
        id="prompt"
        rows="1"
        bind:this={input}
        bind:value={draft}
        {onkeydown}
        placeholder={t('chat.promptPlaceholder')}
        autocomplete="off"
      ></textarea>
      <button
        class="btn btn-primary send"
        type="submit"
        aria-label={t('chat.send')}
        aria-busy={sending}
        disabled={sending || !draft.trim()}
      >
        <Papicon icon="arrow-up" size={18} />
      </button>
    </form>

    {#if started}
      <div class="under">
        <span class="muted small hint">{t('chat.composerHint')}</span>
        <button class="btn btn-ghost" type="button" onclick={reset} disabled={sending}>{t('chat.removeConv')}</button>
      </div>
    {:else}
      <div class="tries">
        <span class="muted">{t('hero.try')}</span>
        {#each examples as example (example.label)}
          <button type="button" title={example.prompt} onclick={() => send(example.prompt)}>{example.label}</button>
        {/each}
      </div>
    {/if}
  </div>

</section>

<style>
  .chat {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .log {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .msg.user {
    align-self: flex-end;
    max-width: 85%;
    padding: 0.625rem 1rem;
    border-radius: 1.125rem 1.125rem 0.375rem 1.125rem;
    background: var(--surface-container);
    white-space: pre-wrap;
  }

  .msg.assistant {
    display: grid;
    grid-template-columns: 1.5rem 1fr;
    gap: 0.75rem;
    align-items: start;
  }

  .msg.assistant p {
    padding-top: 0.125rem;
  }

  .msg.pending p::after {
    content: '…';
    animation: pulse 1s ease-in-out infinite;
  }

  .msg.system {
    text-align: center;
  }

  .end {
    scroll-margin-bottom: 10rem;
  }

  /* Pendant la conversation, le champ reste en bas de l'écran sans sortir de la section. */
  .started .dock {
    position: sticky;
    bottom: 0;
    padding-block: 0.75rem;
    background: var(--background);
  }

  .composer {
    display: flex;
    align-items: flex-end;
    gap: 0.5rem;
    padding: 0.5rem 0.5rem 0.5rem 1.125rem;
  }

  .composer:focus-within {
    outline-color: var(--spark);
  }

  textarea {
    flex: 1;
    min-height: 2.75rem;
    padding: 0.625rem 0;
    border: 0;
    resize: none;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 1.0625rem;
    line-height: 1.5;
  }

  textarea::placeholder {
    color: var(--on-surface-variant);
  }

  textarea:focus {
    outline: none;
  }

  .send {
    width: 2.75rem;
    padding: 0;
  }

  .tries {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.5rem;
    margin-top: 1rem;
    font-size: 0.9375rem;
  }

  .tries button {
    min-height: 2.75rem;
    padding: 0 0.25rem;
    border: 0;
    background: none;
    color: var(--on-surface);
    text-decoration: underline;
    text-decoration-color: color-mix(in srgb, currentColor 30%, transparent);
    text-underline-offset: 0.3em;
    cursor: pointer;
  }

  .tries button:hover {
    text-decoration-color: var(--spark);
  }

  .under {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    margin-top: 0.25rem;
  }

  .tool-label {
    margin-top: 0.5rem;
    color: var(--on-surface-variant);
    font-size: 0.8125rem;
    font-weight: 600;
  }

  pre {
    margin: 0;
    max-height: 12rem;
    overflow: auto;
    padding: 0.625rem 0.75rem;
    border-radius: 0.625rem;
    background: var(--surface-container-low);
    font-size: 0.8125rem;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  pre.failed {
    color: var(--error-color);
  }

  @keyframes pulse {
    50% {
      opacity: 0.25;
    }
  }

  @media (max-width: 40rem) {
    .hint {
      display: none;
    }

    .under {
      justify-content: flex-end;
    }
  }
</style>
