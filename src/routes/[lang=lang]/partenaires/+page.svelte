<script lang="ts">
  import { ListGroup, ListRow } from '@kotbo/ui';
  import Seo from '#lib/components/Seo.svelte';
  import { useTranslations } from '#lib/i18n.ts';

  const { data } = $props();
  const t = $derived(useTranslations(data.lang));
</script>

<Seo lang={data.lang} title={t('partenaires.title')} description={t('partenaires.desc')} />

<div class="wrap">
  <header class="page-head">
    <h1>{t('partenaires.mainTitle')}</h1>
    <p>{t('partenaires.mainDesc')}</p>
  </header>

  <div class="list">
    <ListGroup title={t('partenaires.listTitle')}>
      <ListRow
        label="KarmaCloud"
        description="{t('partenaires.karmaCategory')}. {t('partenaires.karmaDescription')}"
        href="https://gethost.cloud"
        external
      />
    </ListGroup>
  </div>

  <section class="contact section-card" aria-labelledby="contact-title">
    <h2 id="contact-title">{t('partenaires.contactTitle')}</h2>
    <p class="muted">{t('partenaires.contactText')}</p>
    <div class="actions">
      <a class="btn btn-primary" href="https://discord.gg/6EFNjMaxEF" rel="noreferrer">{t('partenaires.contactAction')}</a>
      <a class="btn btn-tonal" href="https://github.com/SparksLyse-Community" rel="noreferrer">{t('partenaires.githubAction')}</a>
    </div>
  </section>
</div>

<style>
  .list {
    max-width: 40rem;
  }

  .contact {
    margin-block: 3rem 5rem;
    padding: 2rem;
    max-width: 40rem;
  }

  .contact h2 {
    font-size: 1.375rem;
    font-weight: 800;
    margin-bottom: 0.5rem;
  }
</style>
