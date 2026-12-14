<!--
  Premier écran : le chat, posé sur la vraie courbe de perte de l'entraînement.
  L'étincelle du logo se place au bout de la courbe : c'est le point où en est le modèle.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { useTranslations, type Lang } from '#lib/i18n.ts';
  import { loadTraining, training } from '#lib/training.svelte.ts';
  import { smooth, toDate } from '#lib/training.ts';
  import { path } from '#lib/i18n.ts';
  import Chat from './Chat.svelte';

  const { lang }: { lang: Lang } = $props();
  const t = $derived(useTranslations(lang));

  // Repère du tracé : x de 10 à 950, y de 40 (perte haute) à 240 (perte basse), sur 1000 × 300.
  const X0 = 10, XW = 940, Y0 = 40, YH = 200;

  let started = $state(false);
  let drawn = $state(false);
  let probe = $state<{ x: number; y: number; label: string } | null>(null);
  let box = $state({ w: 0, h: 0 });
  let curve = $state({ w: 0, h: 0, top: 0, left: 0 });
  let curveEl = $state<HTMLDivElement>();

  const history = $derived(training.history);
  const raw = $derived(history.map((d) => Number(d.loss) || 0));
  // La perte brute oscille d'un lot à l'autre : la ligne principale est la moyenne lissée.
  const smoothed = $derived(smooth(raw));
  // Échelle calée sur la tendance, pas sur les pics bruts : sinon la descente s'écrase en ligne plate.
  // Les pics qui débordent sont coupés par le clip-path de .curve.
  const scale = $derived.by(() => {
    const lo = Math.min(...smoothed), hi = Math.max(...smoothed);
    return (v: number, i: number) => [X0 + (i / Math.max(raw.length - 1, 1)) * XW, Y0 + (1 - (v - lo) / (hi - lo || 1)) * YH];
  });
  const pts = $derived(smoothed.map(scale));
  const toPath = (p: number[][]) => (p.length > 1 ? 'M' + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L') : '');
  const d = $derived(toPath(pts));
  const dRaw = $derived(toPath(raw.map(scale)));

  // Repère SVG → pixels de la section, d'après la place réelle de la courbe (elle change sur mobile).
  $effect(() => {
    box.h;
    box.w;
    if (curveEl) curve = { w: curveEl.offsetWidth, h: curveEl.offsetHeight, top: curveEl.offsetTop, left: curveEl.offsetLeft };
  });
  const toPx = ([x, y]: number[]) => ({ x: curve.left + (x / 1000) * curve.w, y: curve.top + (y / 300) * curve.h });
  const latest = $derived(history.at(-1));
  const end = $derived(pts.length ? toPx(pts.at(-1)!) : toPx([X0 + XW, Y0 + YH]));

  const fmt = (n: number) => n.toLocaleString(lang, { maximumFractionDigits: 3 });
  const when = (ts: number) => toDate(ts).toLocaleString(lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  onMount(async () => {
    await loadTraining();
    requestAnimationFrame(() => (drawn = true));
  });

  function onpointermove(e: PointerEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (started || !pts.length || y < curve.top - 40 || y > curve.top + curve.h + 40 || x < curve.left - 20) return (probe = null);
    const i = Math.round((((x - curve.left) / curve.w) * 1000 - X0) / XW * (pts.length - 1));
    const k = Math.max(0, Math.min(pts.length - 1, i));
    probe = { ...toPx(pts[k]), label: t('hero.probe', { loss: fmt(smoothed[k]), when: when(history[k].timestamp) }) };
  }
</script>

<section
  class="hero night"
  class:started
  aria-labelledby="hero-title"
  bind:clientWidth={box.w}
  bind:clientHeight={box.h}
  {onpointermove}
  onpointerleave={() => (probe = null)}
>
  <div class="curve" class:drawn bind:this={curveEl}>
    {#if d}
      <svg viewBox="0 0 1000 300" preserveAspectRatio="none" role="img" aria-label={t('hero.curve')}>
        <defs>
          <linearGradient id="hero-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#ffb06a" stop-opacity=".16" />
            <stop offset="1" stop-color="#ffb06a" stop-opacity="0" />
          </linearGradient>
          <!-- Le passé s'efface, le présent brille : la ligne s'allume vers l'étincelle. -->
          <linearGradient id="hero-stroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#ffb06a" stop-opacity=".25" />
            <stop offset=".6" stop-color="#ffb06a" stop-opacity=".7" />
            <stop offset="1" stop-color="#ffe2c4" />
          </linearGradient>
        </defs>
        {#each [Y0, Y0 + YH / 2, Y0 + YH] as y}
          <line class="grid" x1="0" y1={y} x2="1000" y2={y} />
        {/each}
        <path class="raw" d={dRaw} />
        <path class="area" d="{d} L{X0 + XW} 300 L{X0} 300 Z" />
        <path class="line" {d} />
      </svg>
    {/if}
  </div>

  {#if box.w}
    <span class="now" class:on={drawn} style:left="{end.x}px" style:top="{end.y}px"></span>
    <img class="spark" class:on={drawn} src="/sparkslyse-mark.svg" alt="" style:left="{end.x}px" style:top="{end.y}px" />
  {/if}

  {#if box.w && !started}
    <a class="caption num" href={path(lang, 'train')} style:left="{end.x}px" style:top="{end.y}px">
      {#if latest}
        <span class="kicker"><span class="live" aria-hidden="true"></span>{t('hero.lossLabel')}</span>
        <strong>{fmt(Number(latest.loss))}</strong>
        <span class="meta">{t('hero.readout', { phase: latest.type, progress: latest.completion })}</span>
      {:else if training.status === 'error'}
        <strong class="msg">{t('hero.readoutError')}</strong>
      {:else}
        <span>{t('hero.readoutLoading')}</span>
      {/if}
      <span class="link">{t('home.liveLink')} <span aria-hidden="true">→</span></span>
    </a>
  {/if}

  {#if probe}
    <span class="probe-guide" style:left="{probe.x}px" style:top="{probe.y}px"></span>
    <span class="probe" style:left="{probe.x}px" style:top="{probe.y}px"></span>
    <span class="probe-label num" style:left="{probe.x}px" style:top="{probe.y}px">{probe.label}</span>
  {/if}

  <div class="main wrap">
    <Chat {lang} bind:started>
      {#snippet intro()}
        <div class="intro">
          <h1 id="hero-title"><span class="drop">{t('hero.title1')}</span> <em class="drop">{t('hero.title2')}</em></h1>
          <p class="lede">{t('hero.lede')}</p>
        </div>
      {/snippet}
    </Chat>
  </div>
</section>

<style>
  .hero {
    position: relative;
    height: 100svh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  /* Une fois la conversation lancée, le fil peut dépasser l'écran. */
  .hero.started {
    height: auto;
    min-height: 100svh;
  }

  .main {
    position: relative;
    z-index: 2;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding-block: clamp(4.5rem, 11svh, 6rem) 32svh;
  }

  .main :global(.chat) {
    width: min(100%, 40rem);
  }

  .started .main {
    justify-content: flex-start;
    padding-block: 6.5rem 1rem;
  }

  .started .main :global(.chat) {
    width: min(100%, 44rem);
    margin-inline: auto;
  }

  .intro {
    margin-bottom: 1rem;
  }

  h1 {
    /* Suit aussi la hauteur : sur un écran bas, le titre rétrécit au lieu de pousser hors de l'écran. */
    font-size: clamp(2.25rem, min(5.8vw, 8.5svh), 5.25rem);
    font-weight: 800;
    line-height: 0.98;
    letter-spacing: -0.045em;
    max-width: 16ch;
  }

  /*
   * Titre « goutte d'eau », dans l'esprit des boutons Kotbo UI : un reflet net en haut des lettres,
   * un dégradé du clair au plus sombre, un liseré de lumière et une ombre douce dessous.
   * Les deux fonds sont découpés dans le texte ; le filtre donne le relief.
   */
  .drop {
    --drop-top: #ffffff;
    --drop-mid: #e3eaf4;
    --drop-low: #9fb0c6;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.7) 0 14%, rgba(255, 255, 255, 0) 38%),
      linear-gradient(180deg, var(--drop-top) 0%, var(--drop-mid) 52%, var(--drop-low) 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: drop-shadow(0 -1px 0 rgba(255, 255, 255, 0.28)) drop-shadow(0 2px 1px rgba(0, 0, 0, 0.45));
  }

  em.drop {
    --drop-top: #ffe9d2;
    --drop-mid: #ffb06a;
    --drop-low: #d9732a;
    font-style: normal;
    filter: drop-shadow(0 -1px 0 rgba(255, 236, 214, 0.35)) drop-shadow(0 2px 1px rgba(0, 0, 0, 0.45));
  }

  /* Sans découpe du fond dans le texte (vieux navigateurs), on garde des couleurs pleines lisibles. */
  @supports not ((-webkit-background-clip: text) or (background-clip: text)) {
    .drop {
      color: var(--on-surface);
    }

    em.drop {
      color: var(--spark);
    }
  }

  .lede {
    margin-top: clamp(0.75rem, 2.5svh, 1.5rem);
  }

  /* La courbe court en bandeau sur toute la largeur, en bas de l'écran. */
  .curve {
    position: absolute;
    inset: auto 0 0;
    height: 30%;
    clip-path: inset(0 100% 0 0);
    transition: opacity 0.5s;
    /* Bords fondus : la courbe sort de la nuit au lieu d'être découpée au cutter. */
    mask-image: linear-gradient(90deg, transparent, #000 12%), linear-gradient(180deg, transparent, #000 18%);
    mask-composite: intersect;
  }

  /* La courbe se dévoile de gauche à droite, comme un entraînement qui avance. */
  .curve.drawn {
    clip-path: inset(0 0 0 0);
    transition: clip-path 2.6s cubic-bezier(0.45, 0, 0.2, 1), opacity 0.5s;
  }

  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .grid {
    stroke: rgba(255, 255, 255, 0.06);
    stroke-dasharray: 2 6;
    vector-effect: non-scaling-stroke;
  }

  .raw {
    fill: none;
    stroke: var(--spark);
    stroke-width: 1;
    opacity: 0.08;
    vector-effect: non-scaling-stroke;
  }

  .area {
    fill: url(#hero-fade);
  }

  .line {
    fill: none;
    stroke: url(#hero-stroke);
    stroke-width: 2.25;
    stroke-linejoin: round;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }

  /* Le trait du « maintenant » : de l'étincelle jusqu'au sol. */
  .now {
    position: absolute;
    z-index: 2;
    bottom: 0;
    width: 1px;
    margin-left: -0.5px;
    background: linear-gradient(180deg, rgba(255, 176, 106, 0.55), transparent);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.6s 2.4s;
  }

  .now.on {
    opacity: 1;
  }

  .spark {
    position: absolute;
    z-index: 3;
    width: 6.5rem;
    height: 6.5rem;
    margin: -3.25rem 0 0 -3.25rem;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.6s 2.2s;
    animation: breathe 4.5s ease-in-out infinite;
  }

  .spark.on {
    opacity: 1;
  }


  .caption {
    position: absolute;
    z-index: 3;
    transform: translate(calc(-100% + 2.25rem), calc(-100% - 3rem));
    display: grid;
    justify-items: end;
    gap: 0.125rem;
    color: var(--on-surface-variant);
    font-size: 0.8125rem;
    text-align: right;
    white-space: nowrap;
    text-decoration: none;
    transition: opacity 0.6s 2.2s;
  }

  .caption .kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  /* Point « en direct » : l'entraînement tourne vraiment. */
  .live {
    width: 0.375rem;
    height: 0.375rem;
    border-radius: 50%;
    background: var(--spark);
    box-shadow: 0 0 0 0 rgba(255, 176, 106, 0.6);
    animation: live 2s ease-out infinite;
  }

  .caption strong {
    color: var(--on-surface);
    font-size: clamp(2rem, 5svh, 2.75rem);
    font-weight: 750;
    line-height: 1;
    letter-spacing: -0.035em;
    font-variant-numeric: tabular-nums;
    margin-block: 0.25rem 0.125rem;
  }

  .caption strong.msg {
    font-size: 0.9375rem;
    letter-spacing: 0;
  }

  .caption .meta {
    opacity: 0.75;
  }

  .caption .link {
    margin-top: 0.625rem;
    padding-top: 0.625rem;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    color: var(--spark);
    font-weight: 600;
  }

  .caption .link span {
    display: inline-block;
    transition: transform 0.2s;
  }

  .caption:hover .link {
    text-decoration: underline;
  }

  .caption:hover .link span {
    transform: translateX(2px);
  }

  .caption:focus-visible {
    outline: 2px solid var(--spark);
    outline-offset: 4px;
    border-radius: 0.25rem;
  }

  .probe-guide {
    position: absolute;
    z-index: 2;
    bottom: 0;
    width: 1px;
    margin-left: -0.5px;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.35), transparent);
    pointer-events: none;
  }

  .probe {
    position: absolute;
    z-index: 3;
    width: 0.625rem;
    height: 0.625rem;
    margin: -0.3125rem 0 0 -0.3125rem;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 0 4px rgba(255, 176, 106, 0.25);
    pointer-events: none;
  }

  .probe-label {
    position: absolute;
    z-index: 3;
    transform: translate(-50%, calc(-100% - 0.875rem));
    padding: 0.375rem 0.625rem;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 0.5rem;
    background: rgba(12, 22, 38, 0.8);
    backdrop-filter: blur(8px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    font-size: 0.75rem;
    white-space: nowrap;
    pointer-events: none;
  }

  .started .curve,
  .started .spark,
  .started .now,
  .started .caption {
    opacity: 0.18;
  }

  @keyframes breathe {
    50% {
      transform: scale(1.08) rotate(6deg);
    }
  }

  @keyframes live {
    70%,
    100% {
      box-shadow: 0 0 0 0.5rem rgba(255, 176, 106, 0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .live,
    .spark {
      animation: none;
    }
  }

  /* Écrans bas (portable 13", paysage) : on resserre pour rester dans l'écran. */
  @media (max-height: 46rem) {
    .curve {
      height: 26%;
    }

    .main {
      padding-bottom: 27svh;
    }

    .caption .link {
      margin-top: 0.375rem;
      padding-top: 0.375rem;
    }
  }

  @media (max-width: 48rem) {
    .curve {
      height: 20%;
      bottom: 5.5rem;
    }

    .main {
      padding-bottom: calc(20svh + 7.5rem);
    }

    .now {
      bottom: 5.5rem;
    }

    .caption strong {
      font-size: 1.5rem;
    }

    .caption .link {
      margin-top: 0.25rem;
      padding-top: 0;
      border-top: 0;
    }

    .caption {
      left: 1.5rem !important;
      top: auto !important;
      bottom: 1rem;
      transform: none;
      justify-items: start;
      text-align: left;
    }
  }
</style>
