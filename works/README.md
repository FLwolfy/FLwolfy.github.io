# Works

Write Markdown in `works/<slug>/index.md` and keep media in `assets/`.
The build publishes each non-draft work at `/works/<slug>/`, separately from
the blog feed and taxonomy. Categories and tags drive the works search.

```markdown
---
title: My project
description: One sentence describing the project.
categories: [Game development]
tags: [Graphics]
production: solo
start: '2025-10'
end: 'present'
cover: assets/cover.webp
---

![The project in use](assets/cover.webp)

## What I built

Describe the project and your role.
```

Enter a verified start month and either an end month or `present`.
Ongoing projects sort first by start month. Finished projects sort by end month,
then by start month. Add alternative text to images in the Markdown body.
If sources only give years, quote both as `YYYY`. If no calendar dates are
documented, omit both fields and give a sourced `duration` label instead
(for example, `6 天（Game Jam）` or `未注明`); these works sort last.

Use `production: solo` or `production: team` for the card's production label.
Set `sticky: true` to feature a work above the regular cards and pin it first
in the browse reel. Pinning does not change the works hero's newest cover.
