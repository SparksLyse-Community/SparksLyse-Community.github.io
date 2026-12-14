<!-- Une phrase de position, épinglée pendant le défilement : les mots s'allument un à un. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { useTranslations, type Lang } from '#lib/i18n.ts';
  import { scrollProgress } from '#lib/reveal.ts';

  const { lang }: { lang: Lang } = $props();
  const t = $derived(useTranslations(lang));

  // Les morceaux surlignés sont les deux promesses vérifiables du projet.
  const words = $derived(
    (['a', 'b', 'c', 'd', 'e'] as const).flatMap((k, i) =>
      t(`manifest.${k}`)
        .split(' ')
        .filter(Boolean)
        .map((w) => ({ w, hl: i % 2 === 1, glue: w.startsWith(',') })),
    ),
  );

  let section: HTMLElement;
  let lit = $state(Infinity);
  let motion = false;

  function update() {
    if (motion) lit = scrollProgress(section, 0.35, 0.6) * words.length;
  }

  onMount(() => {
    motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (motion) lit = 0;
    update();
  });
</script>

<svelte:window onscroll={update} onresize={update} />

<section class="manifest" aria-label={t('manifest.label')} bind:this={section}>
  <div class="stage wrap">
    <p>
      {#each words as word, i (i)}{#if !word.glue && i > 0}{' '}{/if}<span class:hl={word.hl} class:lit={i < lit}>{word.w}</span>{/each}
    </p>
  </div>
</section>

<style>
  .manifest {
    position: relative;
    height: 220vh;
  }

  .stage {
    position: sticky;
    top: 0;
    height: 100svh;
    display: flex;
    align-items: center;
  }

  p {
    max-width: 22ch;
    font-family: var(--font-headline);
    font-size: clamp(1.875rem, 4.4vw, 3.75rem);
    font-weight: 800;
    line-height: 1.12;
    letter-spacing: -0.03em;
  }

  span {
    opacity: 0.14;
    transition: opacity 0.25s;
  }

  span.lit {
    opacity: 1;
  }

  .hl {
    color: var(--primary-color);
  }

  @media (prefers-reduced-motion: reduce) {
    .manifest {
      height: auto;
    }

    .stage {
      position: static;
      height: auto;
      padding-block: 6rem;
    }
  }
</style>
