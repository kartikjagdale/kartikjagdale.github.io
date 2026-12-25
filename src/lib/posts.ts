import { getCollection, type CollectionEntry } from 'astro:content';
import { categories, categoryIds, type CategoryId, type SeriesId } from '../data/taxonomy';

export type Post = CollectionEntry<'blog'>;

const byDate = (a: Post, b: Post) =>
  a.data.date.valueOf() - b.data.date.valueOf() || a.id.localeCompare(b.id);

const bySeriesOrder = (a: Post, b: Post) => (a.data.series?.order ?? 0) - (b.data.series?.order ?? 0);

export function categoryOf(post: Post): CategoryId {
  const [folder] = post.id.split('/');
  if (folder === undefined || !Object.hasOwn(categories, folder)) {
    throw new Error(`Post "${post.id}" is in a folder that src/data/taxonomy.ts does not list.`);
  }
  return folder as CategoryId;
}

export const postPath = (post: Post) => `/blogs/${post.id}`;

/** All posts, oldest first. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog');
  posts.forEach(categoryOf);
  return posts.sort(byDate);
}

export const seriesPosts = (posts: Post[], id: SeriesId) =>
  posts.filter((post) => post.data.series?.id === id).sort(bySeriesOrder);

export type IndexItem = { kind: 'post'; post: Post } | { kind: 'series'; id: SeriesId; posts: Post[] };

/** Categories that have posts, each listing its standalone posts and series oldest first. */
export function groupByCategory(posts: Post[]) {
  return categoryIds
    .map((id) => {
      const items: IndexItem[] = [];
      const seen = new Set<SeriesId>();
      for (const post of posts.filter((p) => categoryOf(p) === id)) {
        const seriesId = post.data.series?.id;
        if (seriesId === undefined) {
          items.push({ kind: 'post', post });
        } else if (!seen.has(seriesId)) {
          seen.add(seriesId);
          items.push({ kind: 'series', id: seriesId, posts: seriesPosts(posts, seriesId) });
        }
      }
      return { id, title: categories[id], items };
    })
    .filter((group) => group.items.length > 0);
}

export function readingMinutes(post: Post): number {
  const words = (post.body ?? '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export const formatDate = (date: Date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
