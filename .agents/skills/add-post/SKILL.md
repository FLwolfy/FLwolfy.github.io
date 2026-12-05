---
name: add-post
description: Create a Markdown post
---

Select rules for changed paths and tag `content`.

Use the front matter in `core/site/scaffolds/post.md` as a starting point and create `blog/<slug>/index.md`. Put article media in the same folder's `assets/` and refer to it with relative links. Look up existing categories and tags in neighboring post front matter and follow the [content rule](../../rulebook/content.md). Set `draft: true` to omit the article page. Draft assets are still public.

Link to other posts at `/blog/<slug>/`. The folder name determines the public URL; do not set a separate permalink.

Close with applicable current evidence using [verify-preview](../verify-preview/SKILL.md).
