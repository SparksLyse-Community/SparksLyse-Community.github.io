import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { createLogger, defineConfig } from 'vite';

// Les sourcemaps de @getpapillon/papicons pointent hors du paquet : bruit sans effet sur le build.
const logger = createLogger();
const warn = logger.warn;
logger.warn = (msg, opts) => {
  if (msg.includes('points to a source file outside its package')) return;
  warn(msg, opts);
};

export default defineConfig({
  customLogger: logger,
  plugins: [
    sveltekit({
      // dist/ : le script des images Open Graph lit ce dossier après le build.
      adapter: adapter({ pages: 'dist', assets: 'dist', fallback: '404.html' }),
      prerender: {
        entries: ['*', '/fr/', '/en/'],
        handleHttpError: 'fail',
      },
    }),
  ],
  // Icônes de @kotbo/ui livrées en sources Svelte : à compiler aussi pour le rendu serveur.
  ssr: { noExternal: ['@getpapillon/papicons', 'lucide-svelte'] },
});
