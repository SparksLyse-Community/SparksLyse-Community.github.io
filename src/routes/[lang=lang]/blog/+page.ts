import { postsFor } from '#lib/blog.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent }) => {
  const { lang } = await parent();
  return { posts: postsFor(lang).map(({ body, ...meta }) => meta) };
};
