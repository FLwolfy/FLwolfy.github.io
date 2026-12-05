# FLwolfy site agent instructions

This is a Hexo 7 site. Keep implementation in `core/`, content in `home/`,
`blog/` and `works/`, and never edit `core/.generated/`.

Read [the rulebook](.agents/rulebook/README.md) before editing. Run
`npm run rules -- --paths <paths> --tags <tags>` and read every selected rule.
Route changing scope again. The rules own requirements; skills own workflow;
[records](.agents/records/README.md) hold decisions and evidence. Follow the
[content rule](.agents/rulebook/content.md) when assigning blog categories or tags.

| Task | Skill |
| --- | --- |
| Create a Markdown post | [add-post](.agents/skills/add-post/SKILL.md) |
| Add a portfolio entry | [add-work](.agents/skills/add-work/SKILL.md) |
| Edit the homepage | [edit-home](.agents/skills/edit-home/SKILL.md) |
| Edit the content of an existing page | [edit-page](.agents/skills/edit-page/SKILL.md) |
| Add a standalone page | [add-page](.agents/skills/add-page/SKILL.md) |
| Change theme tokens, component styles, or layout grid | [theme-styles](.agents/skills/theme-styles/SKILL.md) |
| Add a configurable theme component | [theme-components](.agents/skills/theme-components/SKILL.md) |
| Change site or theme configuration | [edit-config](.agents/skills/edit-config/SKILL.md) |
| Verify changes and keep the local preview current | [verify-preview](.agents/skills/verify-preview/SKILL.md) |
| Deliver a change within its publication authorization | [delivery](.agents/skills/delivery/SKILL.md) |

Work on one clearly owned area at a time. Preserve published routes and
separate reusable theme code from site content and enhancements. Do not push
or publish without explicit authorization.
