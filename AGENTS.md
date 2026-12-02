# FLwolfy site agent instructions

Keep the layout, theme, and content responsibilities separate. Prefer one design system and reusable Astro components over locale-specific markup or ad hoc styles. Source instructions and commit messages are in English; public content uses the language of its directory.

## Start a task

1. Confirm the branch, existing changes, owner, requested behavior, and finite acceptance.
2. Run `npm run rules -- --paths <repository-relative paths>` with the files you expect to touch. Add `--tags` for cross-cutting work (such as `delivery`). Read every listed rule in full; reselect if the scope changes.
3. Follow the relevant skill below. Skills describe procedures, not independent rules or test lists. Keep one implementer per file owner and don't duplicate evidence.

## Task workflows

- [site-change](.agents/skills/site-change/SKILL.md): determine owners, plan and acceptance.
- [site-verify](.agents/skills/site-verify/SKILL.md): execute checks and collect present-tense evidence.
- [site-delivery](.agents/skills/site-delivery/SKILL.md): verify attribution, commit subject and deployment.
- [add-post](.agents/skills/add-post/SKILL.md), [add-project](.agents/skills/add-project/SKILL.md), [edit-cv](.agents/skills/edit-cv/SKILL.md): content workflows.
- [add-page](.agents/skills/add-page/SKILL.md), [add-component](.agents/skills/add-component/SKILL.md): shared presentation workflows.

## Authority and completion

The [rulebook](.agents/rulebook/README.md) owns development requirements; the [README](README.md) owns contributor-facing setup and content instructions. [Records](.agents/records/README.md) hold durable decisions and current evidence when needed; do not read historical records by default. Report only checks actually run, against the current files. Do not commit, push or publish without user authorization.
