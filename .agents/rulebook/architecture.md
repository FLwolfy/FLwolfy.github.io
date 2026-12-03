---
paths: ["core/theme/**","core/site/**","core/content/**"]
tags: ["theme","extension"]
---
# Architecture

Keep generic Hexo generators, layout, tokens and browser features in `core/theme/`. Keep host widgets and pages in `core/site/` and content adapters in `core/content/`. Use the documented `theme_inject` slots instead of importing site files from the theme. Server hooks are CommonJS; esbuild bundles browser TypeScript at generation time.
