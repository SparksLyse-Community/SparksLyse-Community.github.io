import { error } from '@sveltejs/kit';
import { findPost, renderPost } from '#lib/blog.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, params }) => {
  const { lang } = await parent();
  const post = findPost(lang, params.slug);
  if (!post) error(404);
  const { body, ...meta } = post;
  return { post: meta, html: renderPost(post) };
};
