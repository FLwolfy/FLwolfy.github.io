---
paths: ["blog/**","works/**","cv/**","core/site/static/**","core/site/scaffolds/**"]
tags: ["content","post","page"]
---
# Content

Preserve published paths or provide direct redirects when migrating them. Put each article at `blog/<slug>/index.md` with its local media under `assets/`; its public URL is `/blog/<slug>/`. Link directly to canonical URLs. Use category paths declared in `blog/taxonomy.yml`; tags are discovered from posts. Keep portfolio and CV content separate from HTML templates. Do not edit `core/.generated/`.
