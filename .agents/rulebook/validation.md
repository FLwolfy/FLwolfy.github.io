---
paths: ["**"]
tags: ["verify","preview"]
---
# Validation

Run `npm test` for tooling and `npm run lint:styles` for the theme and site stylesheet contract. Use `npm run build` for generated output changes. For visual changes, verify the affected states at port 4321 and save screenshots. For standalone theme changes, use a clean Hexo host with only the copied theme and declared dependencies. Assert generated artifacts, not merely a zero exit code.
