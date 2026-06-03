# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

Personal website and blog hosted at https://kartikjagdale.github.io/ — a Jekyll site deployed via GitHub Pages.

## Development

Run locally with Docker:

```bash
docker-compose up
```

Site available at http://localhost:4000. Live-reloads on file changes (uses `--force_polling`).

No test suite, linter, or build step beyond Jekyll itself. The `github-pages` gem handles all Jekyll plugin dependencies.

## Architecture

**Jekyll static site** using Liquid templates. No JavaScript framework, no bundler.

- `_config.yml` — site metadata, permalink style, front-matter defaults (assigns `section`/`subsection` values by path)
- `_layouts/` — template hierarchy: `default.html` (shell + sidebar) → `post.html`, `blogs.html`, `page.html`, `papershelf.html`
- `_includes/` — `head.html` (assets/meta), `sidebar.html` (navigation)
- `_data/` — YAML data files that drive content listings:
  - `blogs.yml` — blog index structure (categories → topics, supports `type: series` for ordered multi-post series)
  - `papershelf.yml` — reading list config
  - `sections.yml` — top-level section definitions
- `blogs/` — blog posts as Markdown files, organized by category subdirectory (`ai-workflow/`, `software-architecture/`, `javascript-brain-boosters/`, etc.)
- `public/` — static assets (favicon, PDFs)

## Adding a New Blog Post

1. Create a Markdown file in `blogs/<category>/` with a numeric prefix (e.g., `0_slug-name.md`)
2. Add front matter with `permalink`, `layout: post`, and `title`
3. Register the post in `_data/blogs.yml` under the appropriate section — for standalone posts add a `{ title, slug }` entry; for series posts add under a `type: series` block with ordered `posts` array

## Key Conventions

- Blog file naming: `<number>_<slug>.md` (number is ordering within category)
- Permalinks are explicit in front matter: `/blogs/<category>/<slug>`
- The sidebar description is split into two lines (`description_line1`, `description_line2` in `_config.yml`) for layout control
- Front-matter defaults in `_config.yml` auto-assign `section: blogs` and `subsection` based on file path
