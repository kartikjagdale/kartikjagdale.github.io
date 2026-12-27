import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../data/site';
import { getNotes, notePath } from '../lib/notes';
import { getPosts, postPath } from '../lib/posts';

export async function GET(context: APIContext) {
  const posts = (await getPosts()).reverse().map((post) => ({ data: post.data, link: postPath(post) }));
  const notes = (await getNotes()).map((note) => ({ data: note.data, link: notePath(note) }));
  return rss({
    title: site.title,
    description: site.description,
    site: context.site!,
    // Post and note URLs have no trailing slash.
    trailingSlash: false,
    items: [...posts, ...notes]
      .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
      .map(({ data, link }) => ({
        title: data.title,
        description: data.description,
        pubDate: data.date,
        categories: data.tags,
        link,
      })),
  });
}
