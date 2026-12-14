<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
  import TrainingDashboard from '#lib/components/TrainingDashboard.svelte';
  import { useTranslations } from '#lib/i18n.ts';

  const { data } = $props();
  const t = $derived(useTranslations(data.lang));
</script>

<Seo lang={data.lang} title={t('train.title')} description={t('train.desc')} />

<div class="wrap">
  <header class="page-head">
    <h1>{t('train.mainTitle')}</h1>
    <p>{t('train.mainDesc')}</p>
  </header>

  <TrainingDashboard lang={data.lang} />

  <section class="why">
    <h2>{t('train.engage')}</h2>
    <p class="muted">
      {t('train.text')}
      <a href="https://github.com/SparksLyse-Community" rel="noreferrer">GitHub</a>
    </p>
  </section>
</div>

<style>
  .why {
    max-width: 40rem;
    padding-block: 4rem 5rem;
  }

  .why h2 {
    font-size: 1.25rem;
    font-weight: 700;
    margin-bottom: 0.5rem;
  }
</style>
