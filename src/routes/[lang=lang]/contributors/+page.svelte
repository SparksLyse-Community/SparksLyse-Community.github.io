<script lang="ts">
  import { onMount } from 'svelte';
  import { Callout } from '@kotbo/ui';
  import Seo from '#lib/components/Seo.svelte';
  import { useTranslations } from '#lib/i18n.ts';

  const { data } = $props();
  const t = $derived(useTranslations(data.lang));

  type Contributor = {
    login: string;
    displayName?: string;
    avatarUrl: string;
    profileUrl: string | null;
    contributions: number;
    repositories: number;
    role?: string;
  };
  type Cached = { fetchedAt: number; contributors: Contributor[] };

  const ORG = 'SparksLyse-Community';
  const API = 'https://api.github.com';
  const CACHE_KEY = 'sparkslyse-github-contributors-v1';
  const CACHE_HOURS = 6;
  const CACHE_MS = CACHE_HOURS * 60 * 60 * 1000;

  // Membres sans commits visibles sur GitHub, ajoutés à la main.
  const manual: Contributor[] = [
    { login: 'Juste1dev', displayName: 'Tonyx', avatarUrl: 'https://avatars.githubusercontent.com/u/257786487?v=4', profileUrl: 'https://github.com/Juste1dev', contributions: 0, repositories: 0 },
    { login: 'mianie-patooti', displayName: 'Mianie Patooti', avatarUrl: 'https://cdn.discordapp.com/avatars/1079422776068280473/5d0cc34ff3641588f3ca78bd832ff84b.webp?size=128', profileUrl: null, contributions: 0, repositories: 0, role: 'Artiste du projet' },
  ];

  let contributors = $state<Contributor[]>([]);
  let query = $state('');
  let loading = $state(true);
  let status = $state('');
  let message = $state('');

  const filtered = $derived(
    contributors.filter((c) => `${c.displayName ?? c.login} ${c.login}`.toLowerCase().includes(query.trim().toLowerCase())),
  );

  function readCache(): Cached | null {
    try {
      const parsed = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as Cached | null;
      return parsed && Array.isArray(parsed.contributors) && typeof parsed.fetchedAt === 'number' ? parsed : null;
    } catch {
      return null;
    }
  }

  async function fetchAllPages<T>(first: string): Promise<T[]> {
    const items: T[] = [];
    let url: string | null = first;
    while (url) {
      const response: Response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
      if (!response.ok) throw new Error(`GitHub responded with the status ${response.status}.`);
      items.push(...((await response.json()) as T[]));
      url = response.headers.get('Link')?.match(/<([^>]+)>;\s*rel="next"/)?.[1] ?? null;
    }
    return items;
  }

  async function fetchContributors(): Promise<Contributor[]> {
    const repos = await fetchAllPages<{ name: string }>(`${API}/orgs/${ORG}/repos?type=public&per_page=100`);
    const totals = new Map<string, Contributor>();
    let next = 0;

    // 4 dépôts lus en parallèle au plus, pour ménager la limite de l'API.
    async function worker() {
      while (next < repos.length) {
        const repo = repos[next++];
        const list = await fetchAllPages<{ login: string; avatar_url: string; html_url: string; contributions: number }>(
          `${API}/repos/${ORG}/${encodeURIComponent(repo.name)}/contributors?per_page=100`,
        );
        for (const c of list) {
          if (!c.login) continue;
          const existing = totals.get(c.login);
          if (existing) {
            existing.contributions += c.contributions;
            existing.repositories += 1;
          } else {
            totals.set(c.login, { login: c.login, avatarUrl: c.avatar_url, profileUrl: c.html_url, contributions: c.contributions, repositories: 1 });
          }
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, repos.length) }, worker));
    return [...totals.values()];
  }

  function show(cached: Cached, stale: boolean) {
    const merged = new Map(cached.contributors.map((c) => [c.login.toLowerCase(), c]));
    for (const m of manual) {
      const existing = merged.get(m.login.toLowerCase());
      merged.set(m.login.toLowerCase(), existing ? { ...existing, ...m, contributions: existing.contributions, repositories: existing.repositories } : m);
    }
    contributors = [...merged.values()].sort((a, b) => b.contributions - a.contributions);
    const at = new Date(cached.fetchedAt).toLocaleString(data.lang, { dateStyle: 'medium', timeStyle: 'short' });
    status = stale ? `${t('contributors.cachedData')} ${at} · ${t('contributors.refresh')}` : `${t('contributors.updatedOn')} ${at}`;
  }

  async function load(force = false) {
    const cached = readCache();
    if (!force && cached && Date.now() - cached.fetchedAt < CACHE_MS) {
      show(cached, false);
      message = '';
      loading = false;
      return;
    }

    if (cached) show(cached, true);
    message = cached ? t('contributors.update') : t('contributors.connectionAPI');
    loading = true;

    try {
      const fresh = { fetchedAt: Date.now(), contributors: await fetchContributors() };
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(fresh));
      } catch {
        // Stockage indisponible (navigation privée) : la liste s'affiche quand même.
      }
      show(fresh, false);
      message = '';
    } catch (error) {
      if (cached) {
        status += t('contributors.githubUnavailable');
        message = '';
      } else {
        contributors = manual;
        message = error instanceof Error ? `${error.message} ${t('contributors.retry')}` : t('contributors.impossible');
      }
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    status = t('contributors.cacheStatus', { cacheHours: CACHE_HOURS });
    message = t('contributors.connectionAPI');
    load();
  });
</script>

<Seo lang={data.lang} title={t('contributors.title')} description={t('contributors.desc')} />

<div class="wrap">
  <header class="page-head">
    <h1>{t('contributors.mainTitle')}</h1>
    <p>{t('contributors.subTitle')}</p>
    <div class="actions">
      <a class="btn btn-tonal" href="https://github.com/SparksLyse-Community" rel="noreferrer">{t('contributors.seeGithub')}</a>
    </div>
  </header>

  <div class="toolbar">
    <div>
      <p class="num">{contributors.length} {t('contributors.contrib')}</p>
      <p class="muted small" aria-live="polite">{status}</p>
    </div>
    <div class="tools">
      <label class="sr-only" for="search">{t('contributors.search')}</label>
      <input id="search" class="input" type="search" placeholder={t('contributors.search')} autocomplete="off" bind:value={query} />
      <button class="btn btn-tonal" type="button" onclick={() => load(true)} disabled={loading}>{t('comp_training.refresh')}</button>
    </div>
  </div>

  {#if message && !contributors.length}
    <p class="muted state" role="status">{message}</p>
  {:else if message && loading}
    <p class="muted small" role="status">{message}</p>
  {:else if message}
    <Callout variant="warning">{message}</Callout>
  {/if}

  {#if contributors.length && !filtered.length}
    <p class="muted state">{t('contributors.noMatch')}</p>
  {:else if !loading && !contributors.length}
    <p class="muted state">{t('contributors.notFound')}</p>
  {/if}

  <ul class="grid" aria-label={t('contributors.list')}>
    {#each filtered as c (c.login)}
      <li class="section-card person">
        <img src={c.avatarUrl} alt="" width="48" height="48" loading="lazy" />
        <div>
          {#if c.profileUrl}
            <a href={c.profileUrl} rel="noreferrer">{c.displayName ?? c.login}</a>
          {:else}
            <span class="name">{c.displayName ?? c.login}</span>
          {/if}
          <p class="muted small num">
            {c.role ?? `${c.contributions.toLocaleString(data.lang)} ${t('contributors.contribution')} · ${c.repositories} ${t('contributors.repo')}`}
          </p>
        </div>
      </li>
    {/each}
  </ul>
</div>

<style>
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    padding-block: 1.25rem;
    border-block: 1px solid var(--outline-variant);
    margin-bottom: 1.5rem;
  }

  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .input {
    min-height: 2.75rem;
    width: min(100%, 16rem);
  }

  .state {
    padding-block: 2rem;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    gap: 0.75rem;
    margin: 0 0 5rem;
    padding: 0;
    list-style: none;
  }

  .person {
    display: flex;
    align-items: center;
    gap: 0.875rem;
    min-width: 0;
    padding: 0.875rem 1rem;
  }

  .person img {
    width: 3rem;
    height: 3rem;
    flex: none;
    border-radius: 50%;
    object-fit: cover;
    background: var(--surface-container);
  }

  .person div {
    min-width: 0;
  }

  .person a,
  .name {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--on-surface);
    font-weight: 600;
    text-decoration: none;
  }

  .person a:hover {
    text-decoration: underline;
  }
</style>
