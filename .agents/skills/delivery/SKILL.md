---
name: delivery
description: Deliver a change within its publication authorization
---

Select rules for changed paths and tag `delivery`.

Review the worktree and the selected delivery rule. Stage only the intended paths. If authorized, commit locally and verify authorship; do not push or publish without fresh authorization.

Pages uses `.github/workflows/pages.yml` and publishes `core/.generated/public` after `npm run build` (including Pagefind). Keep the Pages concurrency group shared across triggers. Only scheduled and manual runs fetch public ridge activity; if that step fails, the build uses the committed snapshot. The workflow does not commit refreshed data.

Close with applicable current evidence using [verify-preview](../verify-preview/SKILL.md).
