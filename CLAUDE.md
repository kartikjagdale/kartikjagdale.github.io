# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

Personal website and blog at https://kartikjagdale.github.io/ — a static Astro site, strict TypeScript, deployed to GitHub Pages by GitHub Actions.

## Commands

```bash
pnpm install
pnpm dev          # http://localhost:4321
pnpm check        # astro check
pnpm build        # astro build, then the Pagefind index
pnpm check:site   # old URLs and internal links in dist/
```

Run `pnpm check && pnpm build && pnpm check:site` before committing. CI runs the same.

## Architecture

- `src/content/blog/<category>/<slug>.md` — posts; schema in `src/content.config.ts`
- `src/data/taxonomy.ts` — category and series titles; key order is the blog index order
- `src/data/papers.ts` — papershelf entries
- `src/layouts/` — `BaseLayout.astro` (head, header, nav), `PostLayout.astro` (date, reading time, series navigation)
- `src/pages/` — routes. The homepage content is in `index.astro`
- `src/styles/global.css` — the one site stylesheet
- `src/components/WorkflowDiagram.astro` — the homepage SVG diagram and its styles
- `public/` — copied unchanged

## Rules

- URLs must not change. `build.format: 'preserve'` makes `x.astro` build `x.html` and `x/index.astro` build `x/index.html`; `scripts/legacy-urls.txt` lists what must keep resolving.
- `public/public/x` is served at `/public/x`.
- `public/kapila-legal/index.html` is an app's published privacy policy. Change it only when asked.
- Light mode only: no dark values and no `prefers-color-scheme` rules (the privacy policy keeps its own).
- No JavaScript on ordinary pages. `/search` is the only page that loads any.
- `compressHTML` stays `true`; Astro's default drops the spaces between text and inline elements.

## Adding a Post

Create `src/content/blog/<category>/<slug>.md` with `title`, `description`, `date`, `tags` and optionally `updated` and `series: { id, order }`. A new category or series needs a title in `src/data/taxonomy.ts`. There is no index file to edit.
