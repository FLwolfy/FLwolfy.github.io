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

The build compiles the theme without deleting its TypeScript, runs Hexo and
builds the Pagefind search index. GitHub Actions runs the same build and
publishes `public/` directly to GitHub Pages.

Add articles under `source/_posts/`, drafts under `source/_drafts/` and local
article images under `source/images/`. Refer to those images with
`/images/...` URLs. The home carousel list is in `source/_data/images.yml`.
