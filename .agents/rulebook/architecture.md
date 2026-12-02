---
paths: ["themes/**","scripts/**","layout/**","source/js/**","source/css/**"]
tags: ["theme","extension"]
---
# Architecture

Keep generic Hexo generators, layout, tokens and browser features in `themes/shokaX/`. Keep site-specific data, widgets and pages in the host. Use the documented `theme_inject` slots instead of importing site files from the theme. Server hooks are CommonJS; esbuild bundles browser TypeScript at generation time.
