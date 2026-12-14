<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
  import { path, useTranslations } from '#lib/i18n.ts';

  const { data } = $props();
  const t = $derived(useTranslations(data.lang));
</script>

<Seo lang={data.lang} title="{data.post.title} | SparksLyse" description={data.post.description} />

<article class="wrap-narrow prose">
  <p><a href={path(data.lang, 'blog')}>{t('blog.return')}</a></p>
  <h1>{data.post.title}</h1>
  <p class="muted small">
    {t('blog.publishedAt')}
    <time datetime={data.post.pubDate.toISOString()}>{data.post.pubDate.toLocaleDateString(data.lang, { dateStyle: 'long' })}</time>
  </p>
  <!-- Markdown du dépôt, écrit par l'équipe. -->
  {@html data.html}
</article>
