# Edit the homepage

Edit [home.yml](home.yml) and run `npm run server` to preview at
http://localhost:4321/. No template changes are needed:

| Setting | What it controls |
| --- | --- |
| `title` | Homepage heading and site-wide navigation brand |
| `background.light`, `background.dark` | Decorative images under `home/assets/` (SVG, AVIF, WebP, PNG or JPEG). Set `background: false` for the gradient alone. |
| `mountains`, `fish` | Set either to `false` to hide that layer on the homepage |
| `intro.typingDelay` | Milliseconds per typewriter step, from 0 to 300 |
| `intro.ink.jets` | Number of equally spaced jets, from 1 to 24 |
| `intro.ink.darkBrightness` | Dark-theme ink brightness from 0 to 1; set `intro.ink: false` to skip ink entirely |
| `github` | GitHub username used when refreshing the contribution landscape |

The two bundled backgrounds are snapshots of
[FLwolfy/FLwolfy](https://github.com/FLwolfy/FLwolfy/tree/8bde2945f98412d2eda4d0be1aeaf0fd69cd7f41).
The profile repository regenerates its cards daily. Replace the files here
when you want newer snapshots; the website build never downloads them.

`ridge.json` contains 26 UTC weeks of public commit counts, grouped by hour.
Refresh it with `node core/tools/refresh-ridge.cjs` using a signed-in GitHub CLI.
Each mountain groups every fifth week; hover shows the actual counts, not the
normalized values used for the smooth curve.
