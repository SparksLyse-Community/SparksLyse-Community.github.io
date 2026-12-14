<!-- Carte d'appel d'outil, partagée par le chat et les démos de l'accueil. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  const { status, title, preview, children }: { status: 'running' | 'done' | 'error'; title: string; preview: string; children: Snippet } = $props();
</script>

<details class="tool section-card" data-status={status}>
  <summary>
    <span class="dot" aria-hidden="true"></span>
    <span class="title">{title}</span>
    <span class="preview">{preview}</span>
  </summary>
  <div class="body">{@render children()}</div>
</details>

<style>
  .tool {
    padding: 0;
    font-size: 0.875rem;
  }

  summary {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    min-height: 2.75rem;
    padding: 0.5rem 1rem;
    cursor: pointer;
    list-style: none;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  .dot {
    flex: none;
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 50%;
    border: 2px solid var(--outline);
  }

  [data-status='running'] .dot {
    border-top-color: var(--spark);
    animation: spin 0.8s linear infinite;
  }

  [data-status='done'] .dot {
    border-color: #4ade80;
    background: #4ade80;
  }

  [data-status='error'] .dot {
    border-color: var(--error-color);
    background: var(--error-color);
  }

  .title {
    font-weight: 600;
  }

  .preview {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--on-surface-variant);
  }

  .body {
    display: grid;
    gap: 0.375rem;
    padding: 0 1rem 1rem;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
