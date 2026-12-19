// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const site = 'https://sparkslyse.tech/';

// Chat /chat, modèle SparksLyse-336M : en local, `/api` est relayé vers le Space Hugging Face.
// Le token HF (`HF_TOKEN` dans `.env`) reste côté Node et n'est jamais envoyé au navigateur.
// Lecture des `.env` avec Node seul : `vite` n'est pas une dépendance directe, pnpm ne le rend pas importable ici.
// Même ordre que Vite, le dernier fichier l'emporte, et les variables du shell passent avant tout.
function loadEnv(mode) {
  const env = {};
  for (const file of ['.env', '.env.local', `.env.${mode}`, `.env.${mode}.local`]) {
    try {
      Object.assign(env, parseEnv(readFileSync(file, 'utf8')));
    } catch {
      // Fichier absent : rien à charger.
    }
  }
  return { ...env, ...process.env };
}

const env = loadEnv(process.env.NODE_ENV ?? 'development');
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