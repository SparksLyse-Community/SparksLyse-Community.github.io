<script lang="ts">
  import Nav from '#lib/components/Nav.svelte';
  import Footer from '#lib/components/Footer.svelte';
  import { useTranslations } from '#lib/i18n.ts';

  const { data, children } = $props();
</script>

<a class="skip btn btn-primary" href="#contenu">{useTranslations(data.lang)('nav.skip')}</a>
<Nav lang={data.lang} />
<main id="contenu">{@render children()}</main>
<Footer lang={data.lang} />

<style>
  .skip {
    position: absolute;
    left: 1rem;
    top: -4rem;
    z-index: 100;
  }

  .skip:focus {
    top: 0.5rem;
  }
</style>
