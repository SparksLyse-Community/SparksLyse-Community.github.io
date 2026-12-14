<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
  import Chat from '#lib/components/Chat.svelte';
  import { useTranslations } from '#lib/i18n.ts';

  const { data } = $props();
  const t = $derived(useTranslations(data.lang));
  let started = $state(false);
</script>

<Seo lang={data.lang} title={t('chat.title')} description={t('chat.desc')} />

<section class="night page" class:started>
  <div class="inner">
    <Chat lang={data.lang} bind:started>
      {#snippet intro()}
        <img src="/sparkslyse-mark.svg" alt="" width="96" height="96" />
        <h1>{t('chat.heading')}</h1>
        <p class="lede">{t('hero.lede')}</p>
      {/snippet}
    </Chat>
  </div>
</section>

<style>
  .page {
    min-height: 100svh;
    display: flex;
  }

  .inner {
    width: min(100% - 3rem, 44rem);
    margin: 0 auto;
    padding-block: 7rem 2rem;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .started .inner {
    justify-content: flex-start;
  }

  h1 {
    margin-top: 1rem;
    font-size: clamp(2.25rem, 5vw, 3.5rem);
    font-weight: 800;
    letter-spacing: -0.04em;
  }

  .lede {
    margin: 1rem 0 1.5rem;
  }
</style>
