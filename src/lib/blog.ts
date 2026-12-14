import { marked } from 'marked';
import type { Lang } from './i18n';

export interface Post {
  lang: Lang;
  slug: string;
  title: string;
  description: string;
  pubDate: Date;
  body: string;
}

const files = import.meta.glob('/src/blog/*/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** Front matter limité aux champs « clé: valeur » sur une ligne, ceux des articles existants. */
function parse(file: string, raw: string): Post {
  const [, lang, slug] = file.match(/\/src\/blog\/([^/]+)\/(.+)\.md$/)!;
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error(`Front matter manquant : ${file}`);
  const meta = Object.fromEntries(
    match[1].split(/\r?\n/).map((line) => {
      const at = line.indexOf(':');
      return [line.slice(0, at).trim(), line.slice(at + 1).trim().replace(/^"(.*)"$/, '$1')];
    }),
  );
  for (const key of ['title', 'pubDate', 'description']) if (!meta[key]) throw new Error(`${key} manquant : ${file}`);
  return { lang: lang as Lang, slug, title: meta.title, description: meta.description, pubDate: new Date(meta.pubDate), body: match[2] };
}

const posts = Object.entries(files)
  .map(([file, raw]) => parse(file, raw))
  .sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());

export const postsFor = (lang: Lang) => posts.filter((p) => p.lang === lang);
export const findPost = (lang: Lang, slug: string) => posts.find((p) => p.lang === lang && p.slug === slug);
// Contenu écrit par l'équipe dans le dépôt : rendu tel quel en HTML.
export const renderPost = (post: Post) => marked.parse(post.body, { async: false });
