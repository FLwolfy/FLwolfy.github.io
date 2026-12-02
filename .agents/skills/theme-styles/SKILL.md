---
name: theme-styles
description: Change theme tokens, component styles, or Debug Grid
---

Select rules for changed paths and tag `styles`.

Find the existing token role first. Change palette and sizing in the token files; keep component rules focused on layout. Use before/after captures for each visual state affected.

Adjust breakpoint thresholds, columns, gutter, and minimum margins in `themes/shokaX/source/css/_scale.styl`. The container is derived from the column and gutter tokens; `grid-span()` aligns blocks and `grid-units()` sizes fixed spacing. Do not set independent layout widths in components. Verify both themes and check that same-tier resizing only changes outer margins.

Close with applicable current evidence using [verify-preview](../verify-preview/SKILL.md).
