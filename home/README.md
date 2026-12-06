# Edit the homepage

Edit [home.yml](home.yml) and run `npm run server` to preview at
http://localhost:4321/. No template changes are needed:

| Setting | What it controls |
| --- | --- |
| `title` | Homepage heading and site-wide navigation brand |
| `subtitle` | Optional line below the heading; omit the setting to hide it |
| `publication.works`, `publication.blog` | Optional subtitles under Portfolio and Blog, respectively |
| `sky.image` | Sky image under `home/assets/` (WebP, AVIF, PNG or JPEG); set `sky: false` to hide it |
| `sky.fadeStart`, `sky.fadeEnd` | Hero-height percentages where the sky starts fading and becomes fully transparent |
| `sky.lightOpacity` | Overall sky opacity in light mode (0 to 1); dark mode always uses 1 before the height fade |
| `mountains`, `fish` | Set either to `false` to hide that layer on the homepage |
| `intro.typingDelay` | Milliseconds per typewriter step, from 0 to 300 (currently 60) |
| `intro.ink.jets` | Number of equally spaced jets, from 1 to 24 |
| `intro.ink.darkBrightness` | Dark-theme ink brightness from 0 to 1; set `intro.ink: false` to skip ink entirely |
| `github` | GitHub username used when refreshing the contribution landscape |

The sky, navigation, mountains, waves and fish enter once the ink bursts. When ink
is disabled or WebGL is unavailable, they enter as soon as the title finishes.
Click or tap while the title is typing to finish it immediately. The subtitle
fades in once typing ends, including when typing is skipped.

`ridge.json` contains 26 UTC weeks of public commit counts, grouped by hour.
Refresh it with `node core/tools/refresh-ridge.cjs` using a signed-in GitHub CLI.
Each mountain groups every fifth week. Once the mountains finish entering, hover
over a ridge line to see the actual counts, not the normalized values used for
the smooth curve.
