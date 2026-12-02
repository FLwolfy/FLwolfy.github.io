# FLwolfy's Blog

This site uses Hexo and the customized FLwolfy.ShokaX theme. The theme lives in
`themes/shokaX/` as normal source files, copied from revision
`071ccc9656976a3f119752c7888ebf29289f92be` and maintained here. A clone of this
repository contains the full theme; no submodule or separate theme install is needed.

## Build and preview

Use Node.js 24 and npm:

```sh
npm ci
npm run build
python3 -m http.server 4321 --directory public
```

Hexo loads the theme's JavaScript hooks directly and bundles the browser
TypeScript during generation. The site build also creates a Pagefind search
index. See the [theme README](themes/shokaX/README.md) for drop-in setup and
extension slots.

Add articles under `source/_posts/`, drafts under `source/_drafts/` and local
article images under `source/images/`. Refer to those images with
`/images/...` URLs. The home carousel list is in `source/_data/images.yml`.
Run `npm run taxonomy:update` when changing the category tree or introducing
new tags with generated slugs.

## Change workflow

Start at [AGENTS.md](AGENTS.md) for path/tag-selected rules and focused steps
for posts, pages, theme styles, injections, configuration and delivery.
Run `npm run lint:styles` and `npm test` to check the theme and site token policy and
the tooling. Keep preview and evidence local unless publication is requested.

## Layout grid

Change the four breakpoint definitions in [`_scale.styl`](themes/shokaX/source/css/_scale.styl)
to adapt the site. The same tokens drive the layout and the **Debug Grid** overlay.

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
