<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
  import { path, useTranslations } from '#lib/i18n.ts';

  const { data } = $props();
  const t = $derived(useTranslations(data.lang));
</script>

<Seo lang={data.lang} title="{t('blog.title')} | SparksLyse" description={t('blog.desc')} />

<div class="wrap-narrow">
  <header class="page-head">
    <h1>{t('blog.title')}</h1>
    <p>{t('blog.desc')}</p>
  </header>

  {#if data.posts.length}
    <ol>
      {#each data.posts as post (post.slug)}
        <li>
          <time class="muted small" datetime={post.pubDate.toISOString()}>
            {post.pubDate.toLocaleDateString(data.lang, { day: 'numeric', month: 'long', year: 'numeric' })}
          </time>
          <h2><a href={path(data.lang, `blog/${post.slug}`)}>{post.title}</a></h2>
          <p class="muted">{post.description}</p>
        </li>
      {/each}
    </ol>
  {:else}
    <p class="muted">{t('blog.noarticle')}</p>
  {/if}
</div>

<style>
  ol {
    margin: 0 0 5rem;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    gap: 0.375rem;
    padding-block: 1.5rem;
    border-top: 1px solid var(--outline-variant);
  }

  h2 {
    font-size: 1.375rem;
    font-weight: 700;
  }

  h2 a {
    color: var(--on-surface);
    text-decoration: none;
  }

  h2 a:hover {
    text-decoration: underline;
  }
</style>
