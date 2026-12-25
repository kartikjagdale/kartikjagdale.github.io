/** Titles for categories and series. Key order here is the order on the blog index. */

/** A key is the folder name under src/content/blog/. */
export const categories = {
  'ai-workflow': 'AI Workflow',
  'javascript-brain-boosters': 'Javascript Brain Boosters (JS Code Challenges)',
  'software-architecture': 'Software Architecture',
  'on-device-ai': 'On-Device AI',
  'ai-fundamentals': 'AI Fundamentals',
} as const satisfies Record<string, string>;

/** A key is the `series.id` in a post's front matter. */
export const series = {
  'rbac-deep-dive': 'RBAC Deep Dive: Multi-Tenant Access Control',
  'small-model-pdf-summaries': 'Summarizing long PDFs with a small on-device model',
} as const satisfies Record<string, string>;

export type CategoryId = keyof typeof categories;
export type SeriesId = keyof typeof series;

export const categoryIds = Object.keys(categories) as CategoryId[];
export const seriesIds = Object.keys(series) as [SeriesId, ...SeriesId[]];
