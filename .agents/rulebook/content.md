---
paths: ["blog/**","works/**","home/**","core/site/static/**","core/site/scaffolds/**"]
tags: ["content","post","page"]
---
# Content

Keep personal homepage settings, backgrounds, and the ridge activity snapshot
under `home/`, not in theme code.

Preserve published paths or provide direct redirects when migrating them. Put each article at `blog/<slug>/index.md` with its local media under `assets/`; its public URL is `/blog/<slug>/`. Link directly to canonical URLs. Use category paths declared in `blog/taxonomy.yml`; tags are discovered from posts. Keep portfolio content separate from HTML templates. Do not edit `core/.generated/`.
