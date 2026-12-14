<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
  import { useTranslations } from '#lib/i18n.ts';

  const { data } = $props();
  const t = $derived(useTranslations(data.lang));
</script>

<Seo lang={data.lang} title={t('legalCookies.title')} description={t('legalCookies.desc')} />

<article class="wrap-narrow prose">
  <h1>{t('legalCookies.mainTitle')}</h1>
  <p class="lead">{t('legalCookies.lead')}</p>
  <h2>{t('legalCookies.externalTitle')}</h2>
  <p>{t('legalCookies.externalText')}</p>
  <h2>{t('legalCookies.apiChatTitle')}</h2>
  <p>{t('legalCookies.apiChatText')}</p>
  <h2>{t('legalCookies.storageTitle')}</h2>
  <p>{t('legalCookies.storageText')}</p>
</article>
