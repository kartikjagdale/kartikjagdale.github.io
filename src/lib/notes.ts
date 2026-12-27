import { getCollection, type CollectionEntry } from 'astro:content';

export type Note = CollectionEntry<'til'>;

export const notePath = (note: Note) => `/til/${note.id}`;

/** All notes, newest first. */
export async function getNotes(): Promise<Note[]> {
  const notes = await getCollection('til');
  return notes.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id));
}
