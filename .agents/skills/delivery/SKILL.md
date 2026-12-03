---
name: delivery
description: Deliver a change within its publication authorization
---

Select rules for changed paths and tag `delivery`.

Review the worktree and the selected delivery rule. Stage only the intended paths. If authorized, commit locally and verify authorship; do not push or publish without fresh authorization.

Pages uses `.github/workflows/pages.yml` and publishes `core/.generated/public` after `npm run build` (including Pagefind). Share the Pages concurrency group across push, scheduled and manual triggers. Scheduled and manual deployments refresh the public activity snapshot before the build; if the refresh fails, use the committed snapshot.

Close with applicable current evidence using [verify-preview](../verify-preview/SKILL.md).
