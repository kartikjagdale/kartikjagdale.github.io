---
name: til
description: Turn something Kartik just learned into a Today I Learned note and publish it on his blog.
argument-hint: "[what you learned]"
disable-model-invocation: true
---

# Write a TIL note

One note teaches one lesson. Kartik supplies the lesson; you find its shape, check it, write it in his voice and publish it once he approves.

## 1. Setup

Read `~/.claude/til/config.json`: `{ "blog": "<path>", "privateNames": ["..."] }`. If it is missing, ask for the blog's local path and the names that must never be published, then create it. Keep it out of the blog.

Done when `<blog>/src/content/til/` exists.

## 2. Find the lesson

Usually Kartik types the lesson in a fresh session, and what he types is all there is. If he types nothing, suggest up to three lessons from this session, or ask what he learned.

His thoughts may arrive in any order. Put the lesson in one sentence, including why it matters. Name what was learned, not the project it came from. If you are unsure you have it right, ask him.

Done when you can state the lesson in one sentence he would agree with.

## 3. Fill the gaps

If what he typed is enough for a good note, skip to step 4. Otherwise ask only what is missing, one or two questions at a time, chosen for this lesson. Questions that often help:

- What were you doing when it came up? What did you expect, and what happened?
- What is the smallest example that shows it?
- Is there an article, video or docs page to link?

A snippet, diagram or link is optional: include one when it explains the lesson faster than words. Suggest a diagram for a flow, a structure or a before and after.

If all you have is an AI answer or copied code, ask one question that shows he understands it, such as "What would happen if...?"

Done when you could explain the lesson to a colleague with an example.

## 4. Check it

Check the claims against official docs. Run any snippet in a temporary folder and keep its real output. Open every link. If the lesson is wrong or only partly true, tell him before writing.

Done when every claim is checked or on a list of what you could not check.

## 5. Write it

Follow [voice.md](voice.md), at whatever length the lesson needs. A stranger must understand the note without this session.

Never present Claude's work or findings as Kartik's. Mention Claude only when it matters to the reader. When the lesson is how an AI thinks or where it went wrong, the exchange is the story: show what he asked, what it said and how he corrected it, quoting only what was really said.

Then edit it with `<blog>/.claude/skills/humanizer/SKILL.MD`, keeping only its final version. Every opinion, story, feeling and fact must come from Kartik or from step 4.

The note is one Markdown file, `<blog>/src/content/til/<slug>.md`. The slug is short, lowercase and hyphenated, and becomes the URL `/til/<slug>`. The file starts with:

```yaml
---
title: "The lesson in plain words"
description: "One factual sentence."
date: 2026-01-31
tags: ["postgres"]
---
```

Use today's date and one to three specific tags. The title is the page heading, so the body starts with text. Diagrams are SVGs with alt text, saved in `<blog>/public/public/images/` and linked as `/public/images/<name>.svg`. Videos are links.

## 6. Make it safe

The blog and its git history are public. Swap work and private code for a neutral example that shows the same thing. Remove company, customer and project names, internal links, paths and secrets.

Done when a search of the text, filename, images and commit message finds none of the private names.

## 7. Approve and publish

1. Show the full note, what you made neutral and what you could not check. Ask once whether to publish, and revise until he says yes. Nothing is written to the blog before that.
2. That yes covers saving, committing and pushing this note. First make sure the blog is on `main` and up to date with `origin/main`; if it is not, stop and ask.
3. Save the files and run the checks in the blog's `CLAUDE.md`.
4. Commit only this note's files and push. A push to `main` goes live.
5. Wait for `https://kartikjagdale.github.io/til/<slug>` to load, then give him the link.

If he stops early or something fails, save the draft in `~/.claude/til/drafts/` and tell him where it is.
