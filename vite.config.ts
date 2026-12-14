import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { createLogger, defineConfig } from 'vite';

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
      adapter: adapter(),
      prerender: { entries: ['*', '/fr/', '/en/'], handleHttpError: 'fail' }
    })
  ],
  ssr: { noExternal: ['@getpapillon/papicons', 'lucide-svelte'] },
});
