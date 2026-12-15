import type { APIRoute } from 'astro';

const getSitemap = (pagesURL: URL) => `\
<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${pagesURL.href}</loc>
  </sitemap>
</sitemapindex>
`;

export const GET: APIRoute = ({ site }) => {
  const pagesURL = new URL('sitemap-0.xml', site);
  return new Response(getSitemap(pagesURL));
};
