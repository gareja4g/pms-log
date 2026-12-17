# Changelog

All notable changes are listed here. Versions follow [Semantic Versioning](https://semver.org/).

## 1.1.1

- The collector prints the lines of each work note that belong to the date (the whole note when its name has the date, else the sections with the date in their heading, else the last lines). The AI no longer opens note files itself, so all reading goes through the one command you allow. Note lines are cleaned like commits: secrets and hidden words removed, instruction-like lines hidden. Limits: 80 lines per note, 300 in total.

## 1.1.0

Security update for the Snyk W011 warning (third-party content exposure, indirect prompt injection).

- Asks before reading: the skill says what it will read, and no longer pre-approves its own command, so Claude Code asks you first.
- Chat history can be turned off: `/pms-log no chats`, `--no-chats`, or `privacy.readChatHistory: false`.
- Project settings (`.pms-log.json` and `.pms-log/templates`) are off unless `privacy.useProjectSettings: true` is set in your user settings. Their hidden words still apply. **Breaking** for teams that shared a project file: turn it on in each user's own settings.
- The collector hides text that looks like instructions to an AI, flags work notes that contain such text, and fences its output between START and END markers.
- The skill allows only the collector and read-only git commands, and only opens work notes the collector did not flag.

## 1.0.0

- `pms-log`: work logs from git, work notes and Claude Code sessions, in 6 formats.
- `pms-log-chat`: work logs from chats in claude.ai, ChatGPT and other chat apps.
- Tool presets: generic, Jira, Zoho, ClickUp, Clockify and custom fields.
- Settings files (user and project) with validation and safe fallbacks; `/pms-log setup` and `/pms-log config`.
- Custom formats from template files.
- Hours style, rounding, break gap, day-start hour, billable default, language, hidden words.
- Install with `npx skills`, as a Claude Code plugin, or by zip upload.
