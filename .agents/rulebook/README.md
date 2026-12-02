# Development rules

Rules apply to both humans and agents. Select by repository-relative path,
task tag, or explicit rule ID. Example:

```sh
npm run rules -- --paths themes/shokaX/source/css/app.styl --tags styles
```

Read each selected file in full. Paths and tags are ORed, case-sensitive, and
defined in each rule's YAML front matter. `*` matches within one directory;
`**` spans directories. With no arguments, the selector lists all rules.
Add routing tests when selection behavior changes.

- [architecture](architecture.md)
- [content](content.md)
- [styles](styles.md)
- [configuration](configuration.md)
- [validation](validation.md)
- [delivery](delivery.md)
