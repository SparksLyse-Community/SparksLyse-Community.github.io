import { fetchTrainingStatus, type TrainingStatus } from './training.ts';

export const training = $state<{ status: 'loading' | 'ready' | 'error'; history: TrainingStatus[] }>({
  status: 'loading',
  history: [],
});

let pending: Promise<void> | null = null;

export function loadTraining() {
  pending ??= fetchTrainingStatus()
    .then((history) => {
      training.history = history;
      training.status = history.length ? 'ready' : 'error';
    })
    .catch(() => {
      training.status = 'error';
    });
  return pending;
}
