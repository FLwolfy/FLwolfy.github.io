---
paths: ["src/**", "astro.config.mjs"]
tags: [architecture, new-boundary, i18n]
---
# Architecture

Astro routes compose shared layouts and components. Data schemas belong in `src/content.config.ts`, queries in `src/lib/content.ts`, and shell labels and URL construction in `src/lib/locales.ts`. Browser interactions live in small modules; keep pages usable without JavaScript.

English is the default at `/`; Simplified Chinese is namespaced at `/cn/` with `lang="zh-Hans"`. Locales own independent content and use the same layouts, components and tokens. Do not fall back to English for missing Chinese entries or add links to unpublished translations.
