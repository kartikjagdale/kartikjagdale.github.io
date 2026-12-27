# Kartik Jagdale — Personal Blog

Personal site and blog hosted at **https://kartikjagdale.github.io/**

Covers technical and non-technical writing across AI/ML, system design, software architecture, and frontend engineering.

## Topics

- AI fundamentals & agentic workflows
- High-level and low-level system design
- Software architecture
- JavaScript

## Running Locally

Built with [Astro](https://astro.build). Requires Node 24 (22.23.4 or newer works) and pnpm 9.

```bash
pnpm install
pnpm dev          # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `pnpm check` | Type-check |
| `pnpm build` | Build `dist/` and the search index |
| `pnpm preview` | Serve `dist/` |
| `pnpm check:site` | Check old URLs and internal links in `dist/` |

Search works in a built site (`pnpm build && pnpm preview`), not in `pnpm dev`.

## Adding a Post

1. Create `src/content/blog/<category>/<slug>.md`. It is published at `/blogs/<category>/<slug>`.
2. Add front matter:

   ```yaml
   ---
   title: "Post title"
   description: "One factual sentence."
   date: 2026-01-31
   updated: 2026-02-15   # optional
   tags: ["rbac"]
   series:               # optional
     id: rbac-deep-dive
     order: 4
   ---
   ```

3. A new category or series needs a title in `src/data/taxonomy.ts`.

The blog index, series navigation, feed, sitemap and search pick the post up on their own.

## Adding a TIL Note

Create `src/content/til/<slug>.md`. It is published at `/til/<slug>`.

```yaml
---
title: "What I learned"
date: 2026-01-31
tags: ["git"]          # optional
description: "One sentence."   # optional
---
```

`/til/`, the homepage (latest three), feed, sitemap and search pick the note up on their own.

## Theme and Scripts

The site is light by default. Dark applies only when a visitor picks it with the header button; the system setting is not followed, so there are no `prefers-color-scheme` rules. The only scripts are the theme toggle, the homepage bot's eyes and `/search`.

## Project Structure

```
src/content/blog/   → Posts
src/content/til/    → "Today I Learned" notes
src/data/           → Site details, category and series titles, papers
src/layouts/        → Page shell and post layout
src/components/     → Homepage bot, workflow diagram, note list, theme toggle
src/pages/          → Routes
src/styles/         → Stylesheet
public/             → Files copied as they are (public/public/x is served at /public/x)
scripts/            → Site check and the list of URLs that must keep working
```

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds, checks and deploys to GitHub Pages. Pull requests are built and checked only. The repository's Pages source must be set to **GitHub Actions**.

## License

Copyright (C) 2026 Kartik Jagdale.

All original content (blog posts, writing) is licensed under
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) —
free to share with attribution, non-commercial only.

[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC_BY--NC_4.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc/4.0/)
[![No AI Training](https://img.shields.io/badge/No_AI_Training-red.svg)](#)

**AI training restriction:** You may not use any content from this site to train,
fine-tune, or develop machine learning or AI models without explicit written
permission. See [`LICENSE.md`](./LICENSE.md) for full terms.
