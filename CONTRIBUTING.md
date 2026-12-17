# Contributing

Thanks for helping. Keep changes small and focused.

## Before you open a pull request

```bash
npm run check
```

This runs `tools/validate.mjs` (Agent Skills rules, versions, schema and shared files) and the tests. Node.js 20 or later, no dependencies.

## Rules

- **No dependencies.** The collector must run anywhere Node.js runs.
- **Read-only.** The skills never commit, push, post or change project files.
- **Privacy.** No real names, emails, customers or company data in examples, tests or docs.
- **Simple English** in all skill text, and no em dashes (the validator checks this).
- `references/presets.md` is shared: change it in `skills/pms-log/references/` and copy it to `web/pms-log-chat/references/`.

## Adding a new setting

1. Add it to `DEFAULTS` and `RULES` in `skills/pms-log/scripts/settings.mjs`.
2. Add it to `skills/pms-log/config.schema.json` (the validator compares the keys).
3. Use it in the collector or in `SKILL.md`, and document it in `references/settings.md`.
4. Add a test in `tests/`.

## Adding a tool preset

1. Add the name to `PRESETS` and its hours style to `PRESET_HOURS` in `settings.mjs`.
2. Add it to the enum in `config.schema.json`.
3. Add a row to `references/presets.md` (both copies), with an official source link.

## Releasing (maintainers)

1. Update the version in `settings.mjs` (`VERSION`), both `SKILL.md` files (`metadata.version`) and `.claude-plugin/plugin.json`. The validator checks they match.
2. Move the changes in `CHANGELOG.md` under the new version.
3. Commit, then push a tag such as `v1.1.0`. The release workflow checks the tag, runs the tests, and attaches the zips.
