// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

const site = 'https://sparkslyse.tech/';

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
    plugins: [tailwindcss()]
  }
});