export interface Paper {
  title: string;
  url: string;
  /** YYYY-MM-DD */
  date: string;
  /** Papers with notes are listed above the separator, the rest below it. */
  hasNotes: boolean;
}

export const introduction =
  'I read a few papers every week around various topics that interest me. Below you’ll find the most recent ones with my notes (above the line) and links to papers I haven’t annotated yet (below the line). Slowly, I’m making all my notes public—stay tuned! Kartik Rocks';

export const notesSeparator = '— NOTES BELOW THIS LINE —';

export const papers: Paper[] = [];
