// @ts-check
import { defineConfig } from 'astro/config';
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
  markdown: {
    shikiConfig: { theme: 'github-light' },
  },
});
