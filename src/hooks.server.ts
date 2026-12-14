import type { Handle } from '@sveltejs/kit/hooks';

// Le build statique n'a pas d'en-tête Accept-Language : la langue vient de l'URL (/fr/…, /en/…).
export const handle: Handle = ({ event, resolve }) => {
  const lang = event.url.pathname.startsWith('/en') ? 'en' : 'fr';
  return resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', lang) });
};
