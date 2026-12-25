// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

const site = 'https://kartikjagdale.github.io';

export default defineConfig({
  site,
  // `preserve` mirrors src/pages: `x.astro` builds `x.html`, `x/index.astro` builds `x/index.html`.
  // These are the files GitHub Pages served before, so every old URL keeps working.
  build: { format: 'preserve' },
  // The default ('jsx') drops line breaks between text and inline elements, which joins words.
  compressHTML: true,
  integrations: [
    mdx(),
    // The privacy policy is a static file in public/, so the integration cannot see it.
    sitemap({
      customPages: [`${site}/kapila-legal/`],
      // The integration drops the slash from directory indexes. Match their canonical URLs.
      serialize(item) {
        if (/\/(blogs|papershelf)$/.test(item.url)) item.url += '/';
        return item;
      },
    }),
  ],
  // Atkinson Hyperlegible is the site's typeface; IBM Plex is only for the workflow diagram.
  // Downloaded at build time and served from this site.
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Atkinson Hyperlegible Next',
      cssVariable: '--font-atkinson',
      weights: ['400 800'],
      styles: ['normal', 'italic'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Atkinson Hyperlegible Mono',
      cssVariable: '--font-atkinson-mono',
      weights: ['400 700'],
      styles: ['normal'],
      fallbacks: ['ui-monospace', 'Menlo', 'monospace'],
    },
    {
      provider: fontProviders.google(),
      name: 'IBM Plex Sans',
      cssVariable: '--font-plex-sans',
      weights: [400, 600],
      styles: ['normal'],
      fallbacks: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'IBM Plex Mono',
      cssVariable: '--font-plex-mono',
      weights: [600],
      styles: ['normal'],
      fallbacks: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
    },
  ],
  markdown: {
    shikiConfig: { theme: 'github-light' },
  },
});
