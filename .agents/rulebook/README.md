# Development rulebook

Run `npm run rules -- --paths src/components/PostCard.astro --tags delivery` to select rules. Read each result in full. Run with no arguments to list all rules and validate their metadata. Rule front matter contains one-line lists of repository-relative, case-sensitive glob `paths` and/or work `tags`. Keep each rule focused and under 16 KiB, and root instructions under 8 KiB.

| Responsibility | Rule |
| --- | --- |
| Source boundaries, components and locales | [Architecture](architecture.md) |
| Colors, grid, accessibility and motion | [Design](design.md) |
| Editorial sources and metadata | [Content](content.md) |
| Checks and matching evidence | [Validation](validation.md) |
| Git identity and Pages | [Delivery](delivery.md) |
