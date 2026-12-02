# Hsuan-Kai Liao · personal site

An Astro static site for projects, writing, and a CV. English is at `/`; `/cn/` is a Simplified Chinese placeholder with the same layout and theme.

## Preview locally

Use Node 24.22.3 or newer.

```sh
npm ci
npm run dev -- --host 0.0.0.0 --port 4321
```

Open `http://localhost:4321`. Use the moon button to switch theme, or **G** / **Grid** to toggle the column and baseline overlay. On the blog, scroll, drag, or use the arrow keys or buttons to browse the wheel. The ordinary article index works independently.

## Maintenance

| Task | Edit |
| --- | --- |
| Publish a post | Copy a Markdown example in `src/content/posts/en/`; set its unique URL `path`, title, summary, date and topic. Remove the sample flag for real content. |
| Add a project | Add Markdown in `src/content/projects/en/` with order, title, summary, category, technologies and a public repository URL. |
| Edit the CV | Update `src/content/cv/en/profile.json`. Leave the sample flag on until real information is supplied. |
| Add a page | Add an Astro route in `src/pages/` and compose `SiteLayout`, `PageHead` and shared components. |
| Add Chinese content | Add independent records under `src/content/<collection>/cn/` and routes under `src/pages/cn/`. Reuse components and tokens; don't copy English content as fallback. |

Schemas live in `src/content.config.ts`; the visual system lives in `src/styles/tokens.css`. See [AGENTS.md](AGENTS.md) for the rulebook and focused contributor skills.

Run `npm run check`, `npm test` and `npm run build`. The GitHub Pages workflow builds and publishes `dist/` from `main`.
