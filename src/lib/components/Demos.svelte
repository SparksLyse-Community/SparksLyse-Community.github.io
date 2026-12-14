<!--
  Démos des outils du chat. Sur grand écran, la section est épinglée et le défilement vertical
  fait avancer les exemples à l'horizontale ; chaque réponse s'écrit quand sa carte arrive.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { useTranslations, type Lang } from '#lib/i18n.ts';
  import { reveal, scrollProgress } from '#lib/reveal.ts';
  import ToolCard from './ToolCard.svelte';

  const { lang }: { lang: Lang } = $props();
  const t = $derived(useTranslations(lang));

  const demos = $derived([
    { tool: 'Calculatrice', toolEn: 'Calculator', preview: '12*(3+4)', result: '{ "expression": "12*(3+4)", "result": 84 }', q: t('demos.q1'), a: t('demos.a1') },
    { tool: 'Météo', toolEn: 'Weather', preview: 'Lyon', result: '{ "city": "Lyon", "temperature_c": 7, "wind_kmh": 12 }', q: t('demos.q2'), a: t('demos.a2') },
    { tool: 'Date et heure', toolEn: 'Date & time', preview: 'Europe/Paris', result: '{ "timezone": "Europe/Paris", "datetime": "lundi 14 décembre 2026 à 17:05" }', q: t('demos.q3'), a: t('demos.a3') },
    { tool: '', toolEn: '', preview: '', result: '', q: t('demos.q4'), a: t('demos.a4') },
  ]);

  let section: HTMLElement;
  let track: HTMLDivElement;
  let shift = $state(0);
  let progress = $state(1);
  let shown = $state<string[]>(['', '', '', '']);
  let typing = $state(-1);
  const started = new Set<number>();
  let motion = true;

  function type(i: number) {
    if (started.has(i)) return;
    started.add(i);
    const text = demos[i].a;
    if (!motion) return void (shown[i] = text);
    typing = i;
    let n = 0;
    const step = () => {
      shown[i] = text.slice(0, ++n);
      if (n < text.length) setTimeout(step, 14);
      else if (typing === i) typing = -1;
    };
    step();
  }

  function update() {
    const pinned = motion && innerWidth > 768;
    progress = pinned ? scrollProgress(section) : 1;
    shift = pinned ? -progress * Math.max(0, track.scrollWidth - innerWidth) : 0;
    [...track.children].forEach((card, i) => {
      const r = card.getBoundingClientRect();
      if (r.left < innerWidth * 0.8 && r.right > 0 && r.top < innerHeight * 0.85 && r.bottom > 0) type(i);
    });
  }

  onMount(() => {
    motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    update();
  });
</script>

<svelte:window onscroll={update} onresize={update} />

<section class="demos night" id="demos" aria-labelledby="demos-title" bind:this={section}>
  <div class="stage">
    <div class="wrap head">
      <h2 class="h-xl" id="demos-title" use:reveal>{t('demos.title1')}<br />{t('demos.title2')}</h2>
      <p class="lede" use:reveal>{t('demos.lede')}</p>
    </div>

    <div class="track" bind:this={track} style:transform="translateX({shift}px)">
      {#each demos as demo, i (demo.q)}
        <article class="demo section-card">
          <header class="muted small">
            <span>{demo.tool ? (lang === 'fr' ? demo.tool : demo.toolEn) : t('demos.noTool')}</span>
            <span>{t('demos.count', { n: i + 1, total: demos.length })}</span>
          </header>
          <div class="msg user">{demo.q}</div>
          {#if demo.tool}
            <ToolCard status="done" title="{lang === 'fr' ? 'Outil' : 'Tool'} · {lang === 'fr' ? demo.tool : demo.toolEn}" preview={demo.preview}>
              <pre>{demo.result}</pre>
            </ToolCard>
          {/if}
          <div class="msg ai">
            <img src="/sparkslyse-mark.svg" alt="" width="36" height="36" />
            <!-- Texte complet pour les lecteurs d'écran, version tapée pour l'œil. -->
            <p class="sr-only">{demo.a}</p>
            <p aria-hidden="true" class:caret={typing === i}>{shown[i]}</p>
          </div>
        </article>
      {/each}
    </div>

    <div class="wrap">
      <div class="progress" aria-hidden="true"><span style:width="{progress * 100}%"></span></div>
    </div>
  </div>
</section>

<style>
  .demos {
    position: relative;
    height: 340vh;
  }

  .stage {
    position: sticky;
    top: 0;
    height: 100svh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 2.5rem;
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: end;
    gap: 1rem 3rem;
  }

  .track {
    display: flex;
    gap: 1.5rem;
    padding-inline: max(1.5rem, calc((100vw - 76rem) / 2));
    will-change: transform;
  }

  .demo {
    flex: none;
    width: min(30rem, 82vw);
    min-height: 21rem;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .demo header {
    display: flex;
    justify-content: space-between;
  }

  .msg.user {
    align-self: flex-end;
    max-width: 85%;
    padding: 0.625rem 1rem;
    border-radius: 1.125rem 1.125rem 0.375rem 1.125rem;
    background: var(--surface-container);
  }

  .msg.ai {
    display: grid;
    grid-template-columns: 1.5rem 1fr;
    gap: 0.75rem;
  }

  .msg.ai img {
    margin-top: 0.125rem;
  }

  .msg.ai p[aria-hidden] {
    min-height: 3.2em;
  }

  .caret::after {
    content: '';
    display: inline-block;
    width: 0.5em;
    height: 1em;
    margin-left: 0.1em;
    vertical-align: -0.12em;
    background: var(--spark);
    animation: blink 1s steps(1) infinite;
  }

  pre {
    margin: 0;
    padding: 0.625rem 0.75rem;
    border-radius: 0.625rem;
    background: var(--surface-container-low);
    font-size: 0.8125rem;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .progress {
    height: 2px;
    border-radius: 2px;
    background: var(--outline-variant);
    overflow: hidden;
  }

  .progress span {
    display: block;
    height: 100%;
    background: var(--spark);
  }

  @keyframes blink {
    50% {
      opacity: 0;
    }
  }

  /* Petit écran ou animations réduites : les exemples s'empilent, sans épinglage. */
  @media (max-width: 48rem) {
    .demos {
      height: auto;
    }

    .stage {
      position: static;
      height: auto;
      padding-block: 5rem;
    }

    .track {
      flex-direction: column;
      padding-inline: 1.5rem;
    }

    .demo {
      width: 100%;
      min-height: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .demos {
      height: auto;
    }

    .stage {
      position: static;
      height: auto;
      padding-block: 5rem;
    }

    .track {
      flex-wrap: wrap;
    }
  }
</style>
