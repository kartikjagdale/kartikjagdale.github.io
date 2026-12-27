import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { seriesIds } from './data/taxonomy';

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()),
    series: z
      .object({
        id: z.enum(seriesIds),
        order: z.number().int().positive(),
      })
      .optional(),
  }),
});

/** Short "Today I Learned" notes. The file name is the URL: til/<slug>.md is /til/<slug>. */
const til = defineCollection({
  loader: glob({ base: './src/content/til', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { blog, til };
