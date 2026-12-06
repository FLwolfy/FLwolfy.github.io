# Works

Add a work at `works/<slug>/work.yml` and put its media in `assets/`.
The build validates each entry and publishes it at `/works/<slug>/`.
Tags are displayed with each project. No per-project HTML or CSS is needed.

`film.yml` configures the hero title, filmstrip and its empty-collection samples.
Sample covers reference published images under `core/site/static/images/`
and are labeled for assistive technology, non-linking frames. Once works exist, the strip shows their
covers (or a hero image or video poster) and links to their detail pages.
Set the optional `date` to the publication date or an ISO timestamp with a timezone.
Dated works are shown newest first and counted in the publishing activity;
undated works appear after them and do not count as publications.

```yaml
title: My project
summary: One sentence describing the project.
role: What I worked on
motif: Short text for the illustrated placeholder
layout: editorial
accent: plum
tags: [Graphics]
cover: {src: assets/cover.webp, alt: The project in use}
date: 2026-01-10
blocks:
  - type: hero
    variant: full-bleed
    src: assets/cover.webp
    alt: The project in use
  - type: text
    title: What I built and why
    markdown: notes.md
```

The schema accepts `editorial` or `exhibit`, and `plum`, `rose` or `aqua`
for future display options. The current theme uses the shared blog styling
regardless of those choices or the block variants. Blocks render in the
order listed:

| Type | Fields |
| --- | --- |
| `hero` | `src` + `alt` + optional `caption`, or just `caption` for a motif; `full-bleed` or `framed` |
| `split` | `title`, `text`, image object `media`; `media-left` or `media-right` |
| `gallery` | Image objects in `items`; `diptych` or `grid` |
| `compare` | Exactly two image objects in `items`; `side-by-side` |
| `video` | `title`, local MP4/WebM `src`, optional `poster` and WebVTT `captions` |
| `text` | `text` or a local `markdown: notes.md` file (no raw HTML blocks) |
| `links` | `items` with `label` and `href` |

Images use local `assets/…` paths and require alt text. Use captions for
context, especially when presenting a conceptual illustration rather than a
screenshot. Run `npm run build` to check references before previewing.
