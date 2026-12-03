# FLwolfy's Blog

This site uses Hexo 7 and the vendored FLwolfy.ShokaX theme. No Git submodules
or separate theme build are required.

| Directory | Owner |
| --- | --- |
| `core/config/` | Site configuration and ShokaX overrides |
| `core/theme/` | Portable theme, shared layouts, grid, tokens and browser code |
| `core/site/` | Site-specific hooks, injections, scaffolds and shared assets |
| `core/content/` | Content loading, validation and staging for Hexo |
| `core/tools/` | Build, preview, lint, tests and other tooling |
| `blog/` | One Markdown post and its own assets per folder |
| `works/` | Portfolio authoring directory |

## Build and preview

Use Node.js 24 and npm:

```sh
npm ci
npm run server
```

The preview is at http://localhost:4321/blog/. Restart it to pick up authoring
changes. To generate without serving, run `npm run build`. The generated
Hexo source, configuration, database and published output all live in
`core/.generated/`; never edit them. `npm run clean` removes them.
Hexo loads the JavaScript hooks directly, bundles browser TypeScript and
publishes to `core/.generated/public/`; the build indexes it with Pagefind.
See the [theme README](core/theme/README.md) for drop-in setup and extension slots.

## Deploy to GitHub Pages

In the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.
[Deploy Hexo to GitHub Pages](.github/workflows/pages.yml) builds and publishes
on pushes to `main`. It also runs Mondays at 04:23 UTC; to deploy on demand, use
**Actions → Deploy Hexo to GitHub Pages → Run workflow**, selecting `main`.
The published URL is https://flwolfy.github.io/.

Scheduled and manual runs refresh the ridge before building, using GitHub's
built-in token. The refresh only reads public repositories, requires no
custom secret, and writes only to the runner's checkout; it never commits.
If GitHub's API is unavailable or the refresh fails, the deployed build uses
the committed snapshot. Push-triggered builds always use that snapshot.

## Author content

Create `blog/<slug>/index.md` and put that article's media in
`blog/<slug>/assets/`. Write `assets/diagram.webp` in Markdown and in
`cover`; the build publishes these at `/blog/<slug>/assets/...`.
The folder name determines the post URL, `/blog/<slug>/`; don't set
`permalink` in Markdown. The names `archives`, `categories`, `page` and
`tags` are reserved. Use `draft: true` to omit the article page.
Draft assets are still public.

Choose a category hierarchy from [blog/taxonomy.yml](blog/taxonomy.yml), e.g.
`categories: [编程, 前端]`. An undeclared category or a wrong parent fails
the build. Tags need no declaration: put `tags: [interaction, 新标签]` in
front matter. Categories and tags are supplied as osu! wheel metadata, not
public listing pages. Unmapped tag identifiers remain deterministic.

The blog index and posts are under `/blog/`. The index uses published post
covers; only posts can have a sidebar, and it contains only the table of
contents. Former category, tag and archive URLs redirect to `/blog/`.
Link to canonical URLs
directly: the build rejects internal HTML links to redirects or missing
files. Feeds are published at `/blog/rss.xml`, `/blog/atom.xml` and
`/blog/feed.json`; the root feed URLs serve exact copies for subscribers.

The landing page (`/`) shows the site description and recent blog posts.
The portfolio (`/works/`) is empty until projects are added. Create a project
at `works/<slug>/work.yml` to publish it at `/works/<slug>/`.
See [the work schema](works/README.md) for blocks, media and layouts.

The landing hero plots public GitHub commit density: each line is a UTC week,
and its horizontal axis runs from 00:00 to 23:00 UTC. Refresh the committed
snapshot with `node core/tools/refresh-ridge.cjs` using an authenticated
GitHub CLI (or a `GH_TOKEN` supplied in the environment). The build only
reads the snapshot and does not call GitHub. Counts cover the latest 26 UTC
weeks on the default branches of FLwolfy's public repositories; private
repositories, unmerged branches and other owners' repositories are excluded.

## Change workflow

Start at [AGENTS.md](AGENTS.md) for path/tag-selected rules and focused steps
for posts, pages, theme styles, injections, configuration and delivery.
Run `npm run lint:styles` and `npm test` to check the theme and site token policy and
the tooling. Keep preview and evidence local unless publication is requested.

The light/dark control interpolates the theme palette without a character
animation. With reduced motion enabled, the color change is immediate.

## Layout grid

Change the four breakpoint definitions in [`_scale.styl`](core/theme/source/css/_scale.styl)
to adapt the site. The same tokens drive the layout and the **Debug Grid** overlay.
Its column rhythm continues from the container edges across the viewport.
Horizontal guides are 32px apart; it does not show the 8px spacing subgrid.

| Tier | Viewport | Columns | Column | Gutter | Min. margin | Container |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Phone | <768px | 6 | 48px | 8px | 8px | 328px |
| Tablet | 768–1199px | 12 | 48px | 16px | 8px | 752px |
| Desktop | 1200–1599px | 24 | 32px | 16px | 32px | 1136px |
| Wide | ≥1600px | 24 | 48px | 16px | 40px | 1520px |

Each tier centers a fixed container; phones narrower than 344px can shrink the
container to avoid page overflow. Use `grid-span()` for horizontal placement,
`grid-units()` for multiples of 8px, and `$grid-half` or `$hairline` where needed.
Relative text proportions, full-bleed art, and viewport-height effects still
scale with their owning element or viewport.
