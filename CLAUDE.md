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
- `src/content/til/<slug>.md` — "Today I Learned" notes; same config file
- `src/data/taxonomy.ts` — category and series titles; key order is the blog index order
- `src/data/papers.ts` — papershelf entries
- `src/layouts/` — `BaseLayout.astro` (head, header, nav), `ArticleLayout.astro` (title, date, searchable body; used by posts and notes), `PostLayout.astro` (reading time, series navigation)
- `src/pages/` — routes. The homepage content is in `index.astro`
- `src/styles/global.css` — the one site stylesheet, including the dark palette and the grid background
- `src/components/WorkflowDiagram.astro` — the `/workflow` SVG diagram and its styles
- `src/components/ThemeToggle.astro` — the header's light/dark button and its script
- `public/` — copied unchanged

## Rules

- URLs must not change. `build.format: 'preserve'` makes `x.astro` build `x.html` and `x/index.astro` build `x/index.html`; `scripts/legacy-urls.txt` lists what must keep resolving.
- `public/public/x` is served at `/public/x`.
- `public/kapila-legal/index.html` is an app's published privacy policy. Change it only when asked.
- Light is the default. Dark is opt-in through the header button (`data-theme="dark"` on `<html>`, remembered in `localStorage`). Never follow the system setting and add no `prefers-color-scheme` rules (the privacy policy keeps its own).
- A new fixed colour needs a dark counterpart; prefer the variables in `global.css`.
- The only scripts are the theme toggle, the homepage bot's eyes and `/search`.
- `compressHTML` stays `true`; Astro's default drops the spaces between text and inline elements.

## Adding a Post

Create `src/content/blog/<category>/<slug>.md` with `title`, `description`, `date`, `tags` and optionally `updated` and `series: { id, order }`. A new category or series needs a title in `src/data/taxonomy.ts`. There is no index file to edit.

## Adding a TIL Note

Create `src/content/til/<slug>.md` with `title`, `date` and optionally `tags` and `description`. It is published at `/til/<slug>` and appears on `/til/`, the homepage (latest three), the feed, sitemap and search.
