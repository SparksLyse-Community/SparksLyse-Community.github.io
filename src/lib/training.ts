export interface TrainingStatus {
  timestamp: number;
  type: string;
  epoch: string;
  completion: string;
  loss: number;
  tps: string;
  eta: string;
}

const STATUS_URL = 'https://marvideo.fr/lyseai-api/status.json';

export async function fetchTrainingStatus(): Promise<TrainingStatus[]> {
  const res = await fetch(STATUS_URL, { mode: 'cors', cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('Format inattendu');
  return data;
}

export function smooth(values: number[], alpha = 0.08): number[] {
  let acc = values[0];
  return values.map((v) => (acc = acc + alpha * (v - acc)));
}

export function completionRatio(completion: string): number | null {
  const pct = completion.match(/([\d.,]+)\s*%/g)?.at(-1);
  if (!pct) return null;
  return Math.min(1, Number(pct.replace(/[^\d.,]/g, '').replace(',', '.')) / 100);
}

export const toDate = (ts: number) => new Date(ts < 1e12 ? ts * 1000 : ts);

export function roadStep(type: string): number | null {
  if (/sft|chat|conversation/i.test(type)) return 1;
  if (/pre/i.test(type)) return 0;
  return null;
}

export const known = (value: string | undefined) => (value && !/^n\/?a$/i.test(value.trim()) ? value : null);
