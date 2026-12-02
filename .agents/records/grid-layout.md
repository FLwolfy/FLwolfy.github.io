# Fixed layout grid

`themes/shokaX/source/css/_scale.styl` owns the layout geometry; the tier widths are 328, 752, 1136, and 1520 CSS pixels. The small-screen fallback allows the phone container to shrink below 344px (including its minimum margins) rather than overflowing. Relative typography, full-bleed artwork, and viewport-height effects remain separate from fixed content placement.

## Verification

- `npm run build`: 211 files generated; Pagefind indexed 10 pages.
- `npm run lint:styles`: 85 theme and site stylesheets checked.
- `npm test`: 5 passed.
- `npx --no-install hexo generate` in the standalone host: 29 files generated.
- 50 HTML routes and sitemap locations matched the baseline; RSS, Atom, and JSON Feed were byte-identical.
- Browser captures: `/home/ubuntu/screenshots/grid/contact-sheet.jpg`, including 375, 1024, 1280, 1440, 1920, and 2560px with the overlay in both themes.
- At 1280 and 1500px, the header, main, sidebar, cards and footer rectangles matched after subtracting the side margin. The sampled pinned article and featured cards were pixel-identical. The whole centered crop was not pixel-identical; this includes full-width artwork and small differences outside the sampled card regions.
- The desktop wheel panel matched both edges of the 1136px container.
