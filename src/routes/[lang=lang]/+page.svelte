<script lang="ts">
  import { ListGroup, ListRow } from '@kotbo/ui';
  import Seo from '#lib/components/Seo.svelte';
  import Hero from '#lib/components/Hero.svelte';
  import Demos from '#lib/components/Demos.svelte';
  import Manifest from '#lib/components/Manifest.svelte';
  import { path, useTranslations } from '#lib/i18n.ts';
  import { reveal } from '#lib/reveal.ts';
  import { team } from '#lib/team.ts';
  import { training } from '#lib/training.svelte.ts';
  import { completionRatio, roadStep } from '#lib/training.ts';

  const { data } = $props();
  const t = $derived(useTranslations(data.lang));

  const facts = $derived([
    { value: '320', unit: 'M', title: t('facts.params'), text: t('facts.paramsText') },
    { value: data.lang === 'fr' ? '19,2' : '19.2', unit: data.lang === 'fr' ? 'Go' : 'GB', title: t('facts.data'), text: t('facts.dataText') },
    { value: '0', unit: '', title: t('facts.base'), text: t('facts.baseText') },
    { value: 'Apache', unit: '2.0', title: t('facts.license'), text: t('facts.licenseText') },
  ]);
  const road = $derived([
    { title: t('road.s1'), text: t('road.s1Text') },
    { title: t('road.s2'), text: t('road.s2Text') },
    { title: t('road.s3'), text: t('road.s3Text') },
    { title: t('road.s4'), text: t('road.s4Text') },
  ]);
  // L'étape mise en avant vient de la dernière phase publiée par le serveur, pas d'un texte figé.
  const latest = $derived(training.history.at(-1));
  const current = $derived(latest ? roadStep(latest.type) : null);
  const finished = $derived(latest ? completionRatio(latest.completion) === 1 : false);

  const faq = $derived([
    { q: t('comp_faq.faq2Q'), a: t('comp_faq.faq2A') },
    { q: t('comp_faq.faq3Q'), a: t('comp_faq.faq3A') },
    { q: t('comp_faq.faq6Q'), a: t('comp_faq.faq6A') },
  ]);
</script>

<Seo lang={data.lang} title={t('index.title')} description={t('index.desc')} />

<Hero lang={data.lang} />
<Demos lang={data.lang} />

<!-- Passage de la nuit au jour. -->
<div class="dawn" aria-hidden="true"></div>

<section class="facts wrap" id="projet" aria-labelledby="facts-title">
  <h2 class="h-xl" id="facts-title" use:reveal>{t('facts.title1')}<br />{t('facts.title2')}</h2>
  <div class="rows">
    {#each facts as fact (fact.title)}
      <div class="fact" use:reveal>
        <p class="value num">{fact.value}{#if fact.unit}<small>{fact.unit}</small>{/if}</p>
        <div>
          <h3>{fact.title}</h3>
          <p class="muted">{fact.text}</p>
        </div>
      </div>
    {/each}
  </div>
  <p class="muted small source">
    {t('facts.source')}
    <a href={path(data.lang, 'blog/presentation-2026-09-24')}>{t('facts.read')}</a>
  </p>

  <div class="road" use:reveal>
    <h3>{t('road.title')}</h3>
    <ol style:--lit="{current === null ? 0 : current * 25 + 3}%">
      {#each road as step, i (step.title)}
        <li class:past={current !== null && i < current}>
          <div class="pin">
            {#if i === current}<img src="/sparkslyse-mark.svg" alt="" />{:else}<i></i>{/if}
          </div>
          <h4>{step.title}</h4>
          <p class="muted small">{step.text}</p>
          {#if i === current}<span class="tag">{finished ? t('road.done') : t('road.now')}</span>{/if}
        </li>
      {/each}
    </ol>
  </div>
</section>

<Manifest lang={data.lang} />

<section class="people wrap" aria-labelledby="people-title">
  <div class="side" use:reveal>
    <h2 class="h-xl" id="people-title">{t('people.title1')}<br />{t('people.title2')}</h2>
    <p class="lede">{t('people.lede')}</p>
    <div class="actions">
      <a class="btn btn-primary" href="https://discord.gg/6EFNjMaxEF" rel="noreferrer">{t('people.discord')}</a>
      <a class="btn btn-tonal" href={path(data.lang, 'contributors')}>{t('equipe.allContrib')}</a>
    </div>
  </div>
  <div use:reveal>
    <ListGroup title={t('equipe.behind')}>
      {#each team as member (member.name)}
        <ListRow label={member.name} description={member.role} href={member.link} external>
          {#snippet media()}
            <img class="avatar" src={member.avatar} alt="" width="40" height="40" loading="lazy" />
          {/snippet}
        </ListRow>
      {/each}
    </ListGroup>
  </div>
</section>

<section class="wrap support" id="soutien" aria-labelledby="support-title">
  <div class="tip section-card" use:reveal>
    <div class="left">
      <h2 class="h-xl" id="support-title">{t('support.title')}</h2>
      <p class="muted">{t('index.supportSubText')}</p>
      <div class="goal">
        <!-- La jauge se remplit quand elle arrive à l'écran ; la valeur est aussi écrite en texte. -->
        <div class="meter" use:reveal aria-hidden="true">
          <span></span>
        </div>
        <p class="small num"><strong>{t('support.goal')}</strong></p>
        <p class="muted small">{t('support.date')}</p>
      </div>
      <a class="btn btn-primary" href="https://fr.tipeee.com/sparkslyse-ai/" rel="noreferrer">{t('index.supportTipee')}</a>
    </div>
    <div class="lists">
      <ListGroup title={t('index.supportCounterparts')}>
        <ListRow label="2 €" description={t('index.supportCounterpartsText2euros')} />
        <ListRow label="10 €" description={t('index.supportCounterpartsText10euros')} />
      </ListGroup>
      <ListGroup title={t('home.tippers')}>
        <ListRow label="Kyouki" href="https://fr.tipeee.com/user/kyouki" external />
      </ListGroup>
      <p class="muted small">
        {t('home.hostedBy')} <a href={path(data.lang, 'partenaires')}>{t('home.partnersLink')}</a>
      </p>
    </div>
  </div>
</section>

<section class="faq wrap" aria-labelledby="faq-title">
  <h2 class="h-xl" id="faq-title" use:reveal>{t('index.faq')}</h2>
  <div class="section-card-flush list-rows" use:reveal>
    {#each faq as item (item.q)}
      <details>
        <summary>{item.q}</summary>
        <p class="muted">{item.a}</p>
      </details>
    {/each}
  </div>
</section>

<style>
  .dawn {
    height: 50vh;
    /* Interpolation oklab et arrêts intermédiaires : évite le palier gris et les bandes visibles. */
    background: linear-gradient(
      in oklab,
      var(--night) 0%,
      #0d1727 14%,
      #1b2a3f 34%,
      #46546a 50%,
      #8a8f96 63%,
      #c9b9a3 76%,
      #e6dccd 88%,
      var(--cream) 100%
    );
  }

  .facts {
    padding-block: 4rem 6rem;
  }

  .rows {
    margin-top: 3.5rem;
    border-top: 1px solid var(--outline-variant);
  }

  .fact {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    align-items: center;
    gap: 0.5rem 3rem;
    padding-block: 2rem;
    border-bottom: 1px solid var(--outline-variant);
  }

  .value {
    font-family: var(--font-headline);
    font-size: clamp(3rem, 8vw, 6.5rem);
    font-weight: 800;
    line-height: 0.95;
    letter-spacing: -0.05em;
  }

  .value small {
    margin-left: 0.15em;
    font-size: 0.38em;
    letter-spacing: -0.02em;
    color: var(--on-surface-variant);
  }

  .fact h3 {
    font-size: 1.25rem;
    font-weight: 700;
    margin-bottom: 0.25rem;
  }

  .source {
    margin-top: 1.25rem;
  }

  .source a {
    text-decoration: underline;
  }

  .road {
    margin-top: 5rem;
  }

  .road > h3 {
    font-size: 1.375rem;
    font-weight: 800;
  }

  .road ol {
    position: relative;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    margin: 2rem 0 0;
    padding: 0;
    list-style: none;
  }

  /* Le fil de la feuille de route : allumé jusqu'à l'étape en cours, éteint ensuite. */
  .road ol::before {
    content: '';
    position: absolute;
    top: 1.75rem;
    left: 1.75rem;
    right: 0;
    height: 2px;
    background: linear-gradient(90deg, var(--spark-ink) 0 var(--lit), var(--outline-variant) var(--lit));
  }

  .past .pin i {
    background: var(--spark-ink);
    border-color: var(--spark-ink);
  }

  .road li {
    position: relative;
    padding-right: 1.5rem;
  }

  .pin {
    position: relative;
    display: grid;
    place-items: center;
    width: 3.5rem;
    height: 3.5rem;
    margin-bottom: 1rem;
  }

  .pin i {
    width: 0.75rem;
    height: 0.75rem;
    border-radius: 50%;
    background: var(--cream);
    border: 2px solid var(--outline);
  }

  .pin img {
    width: 3.5rem;
    height: 3.5rem;
    animation: breathe 4.5s ease-in-out infinite;
  }

  .road h4 {
    margin: 0;
    font-family: var(--font-headline);
    font-size: 1.0625rem;
    font-weight: 700;
  }

  .tag {
    display: inline-block;
    margin-top: 0.375rem;
    padding: 0.125rem 0.5rem;
    border-radius: 0.375rem;
    background: #fde7d2;
    color: #7a3606;
    font-size: 0.75rem;
    font-weight: 600;
  }

  .people {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    align-items: start;
    gap: 3rem 5rem;
    padding-block: 6rem;
  }

  .side {
    position: sticky;
    top: 7rem;
    display: grid;
    gap: 1.25rem;
    justify-items: start;
  }

  .side .actions {
    margin-top: 0;
  }

  .avatar {
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 50%;
    object-fit: cover;
    background: var(--surface-container);
  }

  .support {
    padding-block: 2rem 6rem;
  }

  .tip {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
    gap: 2rem 4rem;
    padding: clamp(1.5rem, 4vw, 3rem);
  }

  .tip h2 {
    font-size: clamp(2rem, 4vw, 3rem);
  }

  .left {
    display: grid;
    gap: 1rem;
    justify-items: start;
    align-content: start;
  }

  .goal {
    width: 100%;
    display: grid;
    gap: 0.375rem;
  }

  .meter {
    height: 0.625rem;
    border-radius: 1rem;
    background: var(--surface-container);
    overflow: hidden;
  }

  .meter span {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 1rem;
    background: linear-gradient(90deg, var(--primary-color), var(--sky));
    transform-origin: left;
    transition: transform 1.4s cubic-bezier(0.2, 0.8, 0.2, 1) 0.2s;
  }

  /* reveal() pose .hidden-start tant que la jauge n'est pas visible : elle part de zéro. */
  .meter:global(.hidden-start) span {
    transform: scaleX(0);
  }

  .meter:global(.hidden-start) {
    opacity: 1;
    transform: none;
  }

  .lists {
    display: grid;
    gap: 1.5rem;
    align-content: start;
  }

  .lists a {
    text-decoration: underline;
  }

  .faq {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    gap: 2rem 5rem;
    padding-bottom: 7rem;
  }

  .faq h2 {
    font-size: clamp(2rem, 4vw, 3rem);
  }

  summary {
    display: flex;
    align-items: center;
    min-height: 3.5rem;
    padding: 0.75rem 1rem;
    font-weight: 600;
    cursor: pointer;
  }

  summary:focus-visible {
    outline-offset: -2px;
  }

  details p {
    padding: 0 1rem 1rem;
  }

  @keyframes breathe {
    50% {
      transform: scale(1.08) rotate(6deg);
    }
  }

  @media (max-width: 56rem) {
    .people,
    .faq,
    .tip {
      grid-template-columns: 1fr;
    }

    .side {
      position: static;
    }

    .fact {
      grid-template-columns: 1fr;
    }

    .road ol {
      grid-template-columns: 1fr 1fr;
      gap: 2rem 0;
    }

    .road ol::before {
      display: none;
    }
  }
</style>
