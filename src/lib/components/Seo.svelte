<script lang="ts">
  import { page } from '$app/state';
  import { langs, type Lang } from '#lib/i18n.ts';

  const { title, description, lang }: { title: string; description: string; lang: Lang } = $props();

  const SITE = 'https://sparkslyse-community.github.io';
  const pathname = $derived(page.url.pathname);
  // Même nom que celui calculé par scripts/generate-og.mjs.
  const ogName = $derived(pathname.replace(/^\/|\/$/g, '').replaceAll('/', '-').replace(/[^a-zA-Z0-9-_]/g, '-') || 'home');
  const alternate = (other: Lang) => pathname.replace(/^\/(fr|en)\//, `/${other}/`);
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href="{SITE}{pathname}" />
  {#each langs as other (other)}
    <link rel="alternate" hreflang={other} href="{SITE}{alternate(other)}" />
  {/each}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="SparksLyse" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content="{SITE}{pathname}" />
  <meta property="og:image" content="{SITE}/og/{ogName}.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="{SITE}/og/{ogName}.png" />
</svelte:head>
