---
paths: ["blog/**","works/**","home/**","core/site/static/**","core/site/scaffolds/**"]
tags: ["content","post","page"]
---
# Content

Keep personal homepage settings and the ridge activity snapshot
under `home/`, not in theme code.

Preserve published paths or provide direct redirects when migrating them. Put each
article at `blog/<slug>/index.md` with its local media under `assets/`; its public
URL is `/blog/<slug>/`. Link directly to canonical URLs. Keep portfolio content
separate from HTML templates.

Declare blog categories and tags as flat lists in post front matter. The blog
filters derive their options from published posts; there is no central registry
or cross-language mapping. Reuse existing labels from the same language and
taxonomy field, with exact spelling. Do not introduce a new label unless the
user explicitly requests it.
