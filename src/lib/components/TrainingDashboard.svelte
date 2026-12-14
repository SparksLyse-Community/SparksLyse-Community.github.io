<script lang="ts">
  import { onMount } from 'svelte';
  import { Button, Callout, EmptyState, RefreshButton, Segmented } from '@kotbo/ui';
  import { AnalyticsChartCard, AnalyticsSkeleton, KpiTile, type AnalyticsCardMetric } from '@kotbo/ui/analytics';
  import { useTranslations, type Lang } from '#lib/i18n.ts';
  import { fetchTrainingStatus, known, toDate, type TrainingStatus } from '#lib/training.ts';

  const { lang }: { lang: Lang } = $props();
  const t = $derived(useTranslations(lang));

  let history = $state<TrainingStatus[]>([]);
  let loading = $state(true);
  let failed = $state(false);
  let readAt = $state<Date | null>(null);
  let interval = $state<'15' | '30' | '60'>('30');
  let paused = $state(false);
  let countdown = $state(30);

  const latest = $derived(history.at(-1) ?? null);
  const none = '—';

  async function load() {
    loading = true;
    try {
      history = await fetchTrainingStatus();
      failed = false;
    } catch {
      failed = true;
    } finally {
      loading = false;
      readAt = new Date();
      countdown = Number(interval);
    }
  }

  onMount(() => {
    load();
    const timer = setInterval(() => {
      if (paused || loading) return;
      if (--countdown <= 0) load();
    }, 1000);
    return () => clearInterval(timer);
  });

  const kpis = $derived([
    { label: t('comp_training.loss'), value: latest ? String(latest.loss) : none, hint: latest ? `${t('comp_training.lossSub')} : ${latest.type}` : undefined },
    { label: t('comp_training.progression'), value: latest?.completion ?? none, hint: latest?.epoch || undefined },
    { label: t('comp_training.speed'), value: known(latest?.tps) ? `${latest!.tps} t/s` : none, hint: t('comp_training.speedSub') },
    { label: t('comp_training.estimation'), value: known(latest?.eta) ?? none, hint: t('comp_training.estimationSub') },
  ]);

  const fmt4 = (v: number) => v.toLocaleString(lang, { maximumFractionDigits: 4 });
  const fmt0 = (v: number) => v.toLocaleString(lang, { maximumFractionDigits: 0 });
  const labels = $derived(
    history.map((d) => toDate(d.timestamp).toLocaleString(lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })),
  );
  const losses = $derived(history.map((d) => Number(d.loss) || 0));
  // @kotbo/ui arrondit moyenne mobile et moyenne à 0,1 : on passe la perte ×1000 (format la rend à l'échelle) pour garder une courbe lisse.
  const LOSS_SCALE = 1000;
  const speeds = $derived(history.map((d) => (known(d.tps) ? Number(d.tps) : null)));

  // canForecast: false — la projection linéaire de la carte n'a pas de sens pour une perte d'entraînement.
  const metrics = $derived.by<AnalyticsCardMetric[]>(() => {
    const list: AnalyticsCardMetric[] = [
      {
        id: 'loss',
        label: t('comp_training.loss'),
        value: losses.length ? fmt4(losses.at(-1)!) : none,
        values: losses.map((v) => v * LOSS_SCALE),
        spark: losses.slice(-40),
        color: 'var(--spark)',
        invert: true,
        aggregate: 'avg',
        canForecast: false,
        format: (v) => fmt4(v / LOSS_SCALE),
      },
    ];
    if (speeds.some((v) => v !== null && !Number.isNaN(v))) {
      const last = speeds.findLast((v) => v !== null);
      list.push({
        id: 'speed',
        label: t('comp_training.speed'),
        value: last != null ? `${fmt0(last)} t/s` : none,
        values: speeds,
        spark: speeds.slice(-40).map((v) => v ?? 0),
        aggregate: 'avg',
        canForecast: false,
        format: (v) => `${fmt0(v)} t/s`,
      });
    }
    return list;
  });
</script>

<div class="controls">
  <Segmented
    label={t('comp_training.interval')}
    value={interval}
    options={[
      { value: '15', label: '15 s' },
      { value: '30', label: '30 s' },
      { value: '60', label: '1 min' },
    ]}
    onchange={(v) => {
      interval = v;
      countdown = Number(v);
    }}
  />
  <Button variant="secondary" icon={paused ? 'play' : 'pause'} aria-pressed={paused} onclick={() => (paused = !paused)}>
    {paused ? t('comp_training.resume') : t('comp_training.pause')}
  </Button>
  <RefreshButton onclick={load} {loading} label={t('comp_training.refresh')} />
  <p class="muted small num" aria-live="polite">
    {paused ? t('comp_training.paused') : t('comp_training.nextIn', { s: countdown })}
  </p>
</div>

<div class="kpis">
  {#each kpis as kpi (kpi.label)}
    <KpiTile label={kpi.label} value={kpi.value} hint={kpi.hint} />
  {/each}
</div>

<section class="stats" aria-labelledby="loss-title">
  <header>
    <h2 id="loss-title">{t('comp_training.stats.title')}</h2>
    <p class="muted small num">
      {history.length}
      {t('comp_training.stats.allPoints')}
      {#if readAt}· {t('comp_training.stats.updated')} {readAt.toLocaleTimeString(lang)}{/if}
    </p>
  </header>

  {#if loading && history.length === 0}
    <AnalyticsSkeleton />
  {:else if failed && history.length === 0}
    <Callout variant="warning" title={t('comp_training.stats.error')}>
      {t('comp_training.stats.errorSub')}
      {#snippet actions()}
        <Button variant="secondary" onclick={load}>{t('comp_training.retry')}</Button>
      {/snippet}
    </Callout>
  {:else if losses.length === 0}
    <EmptyState title={t('comp_training.stats.empty')} />
  {:else}
    <AnalyticsChartCard
      {metrics}
      {labels}
      busy={loading}
      smooth
      smoothingWindowSize={20}
      storageKey="sparkslyse-train-chart"
      views={[
        { id: 'line', icon: 'line-chart', label: t('comp_training.viewLine') },
        { id: 'table', icon: 'table', label: t('comp_training.viewTable') },
      ]}
    />
  {/if}
</section>

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  .kpis {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
    gap: 0.75rem;
    margin-top: 1.5rem;
  }

  .stats {
    margin-top: 2rem;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.5rem 1rem;
    margin-bottom: 1rem;
  }

  h2 {
    font-size: 1.0625rem;
    font-weight: 700;
  }
</style>
