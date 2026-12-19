// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';

const site = 'https://sparkslyse.tech/';

// Chat /chat, modèle SparksLyse-336M : en local, `/api` est relayé vers le Space Hugging Face.
// Le token HF (`HF_TOKEN` dans `.env`) reste côté Node et n'est jamais envoyé au navigateur.
const env = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');
const hfToken = (env.HF_TOKEN || env['TOKEN-HUGGING_FACE_API_KEY'] || '').trim();
const hfSpaceUrl = (env.HF_SPACE_URL || 'https://electrolynx-sparkslyse-320m.hf.space').replace(/\/+$/, '');

export default defineConfig({
  integrations: [
    react(),
    sitemap({
      filter: (page) => page !== site,
      i18n: {
        defaultLocale: 'fr',
        locales: { fr: 'fr', en: 'en' }
      },
      namespaces: { news: false, image: false, video: false }
    })
  ],

  site,

  i18n: {
    defaultLocale: "fr",
    locales: ['fr', "en", 'es'],
    routing: {
      prefixDefaultLocale: true,
      redirectToDefaultLocale: false
    }
  },

  vite: {
    plugins: [tailwindcss()],
    server: {
      proxy: {
        '/api/gradio_api': {
          target: hfSpaceUrl,
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/api/, ''),
          headers: hfToken ? { Authorization: /^Bearer\s+/i.test(hfToken) ? hfToken : `Bearer ${hfToken}` } : undefined
        }
      }
    }
  }
});