<script lang="ts">
  import { page } from '$app/state';
  import { path, useTranslations } from '#lib/i18n.ts';
  import Nav from '#lib/components/Nav.svelte';
  import Footer from '#lib/components/Footer.svelte';

  const lang = $derived(page.url.pathname.startsWith('/en/') ? 'en' : 'fr');
  const t = $derived(useTranslations(lang));
</script>

<svelte:head><title>{t('notFound.title')} | SparksLyse</title></svelte:head>

<Nav {lang} />
<main class="wrap page-head">
  <h1>{page.status === 404 ? t('notFound.title') : page.error?.message}</h1>
  <p>{t('notFound.text')}</p>
  <div class="actions"><a class="btn btn-primary" href={path(lang)}>{t('notFound.back')}</a></div>
</main>
<Footer {lang} />
