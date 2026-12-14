<script lang="ts">
  import { page } from '$app/state';
  import { languages, langs, path, useTranslations, type Lang } from '#lib/i18n.ts';

  const { lang }: { lang: Lang } = $props();
  const t = $derived(useTranslations(lang));
  const swap = (other: Lang) => page.url.pathname.replace(/^\/(fr|en)\//, `/${other}/`);

  const links = $derived([
    { href: path(lang, 'train'), label: t('nav.train') },
    { href: path(lang, 'blog'), label: t('nav.blog') },
    { href: path(lang, 'equipe'), label: t('nav.team') },
    { href: path(lang, 'contributors'), label: t('footer.contributors') },
    { href: path(lang, 'partenaires'), label: t('footer.partners') },
    { href: 'https://discord.gg/6EFNjMaxEF', label: 'Discord' },
    { href: 'https://github.com/SparksLyse-Community', label: 'GitHub' },
    { href: 'https://fr.tipeee.com/sparkslyse-ai/', label: 'Tipeee' },
    { href: path(lang, 'mentions-legales'), label: t('footer.legal') },
    { href: path(lang, 'politique-confidentialite'), label: t('footer.confi') },
    { href: path(lang, 'politique-cookies'), label: t('footer.cookies') },
    { href: path(lang, 'cgu'), label: t('footer.cgu') },
  ]);
</script>

<footer class="night">
  <div class="wrap">
    <div class="cta">
      <h2 class="h-xl">{t('footer.cta1')}<br />{t('footer.cta2')}</h2>
      <a class="btn btn-primary" href={path(lang)}>{t('footer.ctaBtn')}</a>
    </div>

    <nav class="links" aria-label={t('footer.nav')}>
      {#each links as link (link.href)}
        <a href={link.href} rel={link.href.startsWith('http') ? 'noreferrer' : undefined}>{link.label}</a>
      {/each}
      {#each langs.filter((l) => l !== lang) as other (other)}
        <a href={swap(other)} hreflang={other} lang={other}>{languages[other]}</a>
      {/each}
    </nav>

    <p class="muted small warning">{t('index.warning')}</p>
    <p class="muted small">{t('footer.builtWith')} <a class="credit" href="https://kotbo.fr" rel="noreferrer">Kotbo UI</a> (<a class="credit" href="https://github.com/Kotbo-Bot/kotbo-ui" rel="noreferrer">GitHub</a>)</p>
    <p class="wordmark" aria-hidden="true">SparksLyse</p>
  </div>
</footer>

<style>
  footer {
    margin-top: auto;
    padding-block: 5rem 2.5rem;
    overflow: hidden;
  }

  .cta {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: end;
    gap: 2rem;
  }

  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 0 1.25rem;
    margin-top: 4rem;
    padding-top: 1.5rem;
    border-top: 1px solid var(--outline-variant);
  }

  .links a {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    color: var(--on-surface-variant);
    font-size: 0.875rem;
    text-decoration: none;
  }

  .links a:hover {
    color: var(--on-surface);
    text-decoration: underline;
  }

  .credit {
    color: var(--on-surface);
    text-decoration: underline;
  }

  .warning {
    margin-top: 1rem;
  }

  /* Le nom en très grand, à peine plus clair que le fond : une signature, pas un texte à lire. */
  .wordmark {
    margin-top: 3rem;
    font-family: var(--font-headline);
    font-weight: 800;
    font-size: clamp(4rem, 17vw, 15rem);
    line-height: 0.8;
    letter-spacing: -0.06em;
    color: #101c2f;
    user-select: none;
  }
</style>
