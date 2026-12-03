---
paths: ["core/theme/**","core/site/**","core/content/**"]
tags: ["theme","extension"]
---
# Architecture

Keep generic Hexo generators, layout, tokens and browser features in `core/theme/`. Keep host pages and assets in `core/site/` and content adapters in `core/content/`. Render theme components explicitly in the owning templates; pass site-specific settings through `core/config/`, not template injection or imports from the host. Server hooks are CommonJS; esbuild bundles browser TypeScript at generation time.
