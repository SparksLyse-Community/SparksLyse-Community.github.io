import { fetchTrainingStatus, type TrainingStatus } from './training.ts';

/** État partagé de l'entraînement : un seul appel au serveur par visite pour toute la page d'accueil. */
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
