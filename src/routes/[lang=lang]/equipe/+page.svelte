<script lang="ts">
  import { ListGroup, ListRow } from '@kotbo/ui';
  import Seo from '#lib/components/Seo.svelte';
  import { path, useTranslations } from '#lib/i18n.ts';
  import { team as members } from '#lib/team.ts';

  const { data } = $props();
  const t = $derived(useTranslations(data.lang));

</script>

<Seo lang={data.lang} title={t('equipe.title')} description={t('equipe.desc')} />

<div class="wrap">
  <header class="page-head">
    <h1>{t('equipe.mainTitle')}</h1>
    <p>{t('equipe.mainDesc')}</p>
    <div class="actions">
      <a class="btn btn-primary" href="https://discord.gg/6EFNjMaxEF" rel="noreferrer">{t('equipe.joinCommunity')}</a>
      <a class="btn btn-tonal" href="https://github.com/SparksLyse-Community" rel="noreferrer">{t('equipe.seeGithub')}</a>
      <a class="btn btn-ghost" href={path(data.lang, 'contributors')}>{t('equipe.allContrib')}</a>
    </div>
  </header>

  <div class="cols">
    <ListGroup title={t('equipe.behind')}>
      {#each members as member (member.name)}
        <ListRow label={member.name} description="{member.role}. {member.text}" href={member.link} external>
          {#snippet media()}
            <img class="avatar" src={member.avatar} alt="" width="40" height="40" loading="lazy" />
          {/snippet}
        </ListRow>
      {/each}
    </ListGroup>

    <ListGroup title={t('equipe.contrib')}>
      <ListRow label={t('equipe.codeTitle')} description={t('equipe.code')} href="https://github.com/SparksLyse-Community" external />
      <ListRow label={t('equipe.trainingTitle')} description={t('equipe.training')} href={path(data.lang, 'train')} />
      <ListRow label={t('equipe.communityTitle')} description={t('equipe.community')} href="https://discord.gg/6EFNjMaxEF" external />
    </ListGroup>
  </div>
</div>

<style>
  .cols {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    align-items: start;
    gap: 2rem;
    padding-bottom: 5rem;
  }

  .avatar {
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 50%;
    object-fit: cover;
    background: var(--surface-container);
  }

  @media (max-width: 56rem) {
    .cols {
      grid-template-columns: 1fr;
    }
  }
</style>
