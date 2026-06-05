# Kartik Jagdale — Personal Blog

Personal site and blog hosted at **https://kartikjagdale.github.io/**

Covers technical and non-technical writing across AI/ML, system design, software architecture, and frontend engineering.

## Topics

- AI fundamentals & agentic workflows
- High-level and low-level system design
- Software architecture
- JavaScript

## Running Locally

Requires Docker and Docker Compose.

```bash
git clone https://github.com/kartikjagdale/kartikjagdale.github.io.git
cd kartikjagdale.github.io
docker-compose up
```

Open **http://localhost:4000** in your browser. Changes to source files reload automatically.

## Project Structure

```
_config.yml       → Jekyll site configuration
_layouts/         → HTML layout templates
_includes/        → Reusable partials
blogs/            → Blog post source files
public/           → Static assets (CSS, images, PDFs)
index.html        → Homepage
Dockerfile        → Docker image for local development
docker-compose.yml → Local dev service config
Gemfile           → Ruby gem dependencies
robots.txt        → AI crawler block rules
```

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
