import { langs } from '#lib/i18n.ts';
import { postsFor } from '#lib/blog.ts';

export const prerender = true;

const SITE = 'https://sparkslyse-community.github.io';
const PAGES = ['', 'chat', 'train', 'equipe', 'contributors', 'partenaires', 'blog', 'mentions-legales', 'politique-confidentialite', 'politique-cookies', 'cgu'];

export function GET() {
  const urls = langs.flatMap((lang) => [
    ...PAGES.map((p) => `${SITE}/${lang}/${p ? `${p}/` : ''}`),
    ...postsFor(lang).map((post) => `${SITE}/${lang}/blog/${post.slug}/`),
  ]);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
}
