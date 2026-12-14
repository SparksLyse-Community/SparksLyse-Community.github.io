<script lang="ts">
  import { page } from '$app/state';
  import { path, useTranslations, type Lang } from '#lib/i18n.ts';

  const { lang }: { lang: Lang } = $props();
  const t = $derived(useTranslations(lang));

  let open = $state(false);
  let scrolled = $state(false);
  let onNight = $state(true);
  let bar: HTMLElement;

  const links = $derived([
    { href: path(lang, 'chat'), label: t('nav.chat') },
    { href: path(lang, 'train'), label: t('nav.train') },
    { href: path(lang, 'blog'), label: t('nav.blog') },
    { href: path(lang, 'equipe'), label: t('nav.team') },
  ]);
  const current = (href: string) => page.url.pathname.startsWith(href);

  /** Couleur de la barre selon ce qui défile dessous : sections .night ou pages crème. */
  function update() {
    scrolled = scrollY > 24;
    const under = document.elementsFromPoint(innerWidth / 2, 40).find((el) => !bar.contains(el));
    onNight = !!under?.closest('.night');
  }

  $effect(() => {
    page.url.pathname;
    open = false;
    requestAnimationFrame(update);
  });
</script>

<svelte:window onscroll={update} onresize={update} onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<header class="nav" class:scrolled class:night-under={onNight} bind:this={bar}>
  <div class="bar">
    <a class="brand" href={path(lang)} aria-label={t('nav.home')}>
      <img src="/sparkslyse-mark.svg" alt="" width="52" height="52" />
      SparksLyse
    </a>

    <button class="btn btn-ghost menu-btn" type="button" aria-expanded={open} aria-controls="main-nav" onclick={() => (open = !open)}>
      {t('nav.menu')}
    </button>

    <nav id="main-nav" class:open aria-label={t('nav.main')}>
      {#each links as link (link.href)}
        <a href={link.href} aria-current={current(link.href) ? 'page' : undefined}>{link.label}</a>
      {/each}
      <a href="https://github.com/SparksLyse-Community" rel="noreferrer">GitHub</a>
    </nav>
  </div>
</header>

<style>
  .nav {
    position: fixed;
    inset: 0 0 auto;
    z-index: 60;
    padding-top: 0.75rem;
    color: var(--on-surface);
  }

  .night-under {
    color: #e8eef6;
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    width: min(100% - 2rem, 76rem);
    min-height: 4rem;
    margin-inline: auto;
    padding-inline: 0.5rem;
    border-radius: 1rem;
    transition: background-color 0.3s, box-shadow 0.3s, width 0.4s;
  }

  /* Une fois la page défilée : barre compacte, le seul élément en verre dépoli du site. */
  .scrolled .bar {
    width: min(100% - 2rem, 60rem);
    background: rgba(251, 249, 244, 0.86);
    box-shadow: 0 0 0 1px rgba(16, 32, 58, 0.08), 0 10px 30px -14px rgba(16, 32, 58, 0.25);
    backdrop-filter: blur(14px) saturate(1.4);
    -webkit-backdrop-filter: blur(14px) saturate(1.4);
  }

  .scrolled.night-under .bar {
    background: rgba(9, 17, 30, 0.78);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.07), 0 10px 30px -12px rgba(0, 0, 0, 0.6);
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding-inline: 0.5rem;
    font-weight: 800;
    font-size: 1.0625rem;
    text-decoration: none;
  }

  nav {
    display: flex;
    gap: 0.125rem;
  }

  nav a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    padding-inline: 0.75rem;
    border-radius: 0.75rem;
    font-size: 0.9375rem;
    font-weight: 500;
    text-decoration: none;
    opacity: 0.85;
  }

  nav a:hover {
    opacity: 1;
    background: rgba(127, 127, 127, 0.12);
  }

  nav a[aria-current='page'] {
    opacity: 1;
    font-weight: 700;
  }

  .menu-btn {
    display: none;
    color: inherit;
  }

  @media (max-width: 44rem) {
    .menu-btn {
      display: inline-flex;
    }

    nav {
      display: none;
      position: absolute;
      top: calc(100% + 0.5rem);
      left: 1rem;
      right: 1rem;
      flex-direction: column;
      padding: 0.5rem;
      border-radius: 1rem;
      background: #0c1626;
      color: #e8eef6;
      box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.6);
    }

    nav.open {
      display: flex;
    }
  }
</style>
