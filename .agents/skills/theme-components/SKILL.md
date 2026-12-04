---
name: theme-components
description: Add a configurable theme component
---

Select rules for changed paths and tag `extension`.

Put reusable markup and browser behavior in the theme and call the component directly from its owning layout. Keep host assets and settings in the host. Document any new theme settings and defaults.

For loading UI, include `core/theme/layout/_mixin/braid.pug` and call `+loadingBraid('unique-gradient-id', __('loading'), 'compact')`. The label and compact size are optional; use a distinct ID for each instance and hide the component when loading finishes. The shared styles respect reduced motion.

Close with applicable current evidence using [verify-preview](../verify-preview/SKILL.md).
