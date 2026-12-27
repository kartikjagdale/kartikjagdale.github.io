---
title: "How to stop Claude Code adding itself as co-author on commits"
description: "Setting attribution to empty strings in Claude Code's settings.json removes the Co-Authored-By line from commits and the attribution line from pull requests."
date: 2026-12-27
tags: ["claude-code", "git"]
---

When Claude Code makes a commit for you, it adds itself as a co-author:

```text
Add a.txt

Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>
```

I wanted to stop this. It turns out to be one setting.

Open `~/.claude/settings.json` and add this next to your other settings:

```json
{
  "attribution": {
    "commit": "",
    "pr": "",
    "sessionUrl": false
  }
}
```

Let's see what each one does:

1. `commit` is the text added to commits. Empty means no `Co-Authored-By` line.
2. `pr` is the same thing for pull request descriptions.
3. `sessionUrl` is a link to your Claude session, added when you use Claude Code on the web or through Remote Control. `false` removes it.

Now the same commit looks like this:

```text
Add a.txt
```

You may ask, isn't there a shorter way? Yes, and it's the one I found first:

```json
{ "attribution": false }
```

It does the same thing, but it needs Claude Code v2.1.281 or later. Older versions skip the whole settings file when they see it, so you would lose your other settings too. Claude pointed this out and suggested the longer version, so that's the one I use.

This file covers all your projects on that computer. Commits you already made keep the line.

All the options are in the [Claude Code settings reference](https://code.claude.com/docs/en/settings-reference#attribution).
