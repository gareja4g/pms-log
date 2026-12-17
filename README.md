# pms-log

AI agent skills that turn your day's work into copy-ready time logs for your time tracker or project management tool.

You finish your work, type `/pms-log`, and get a clean entry for your timesheet, a one-line update, a standup, a client summary or CSV rows. It is built from what really happened (git commits, changed files, work notes, AI chat sessions), never invented.

| Skill | Use it in | Reads |
|---|---|---|
| **pms-log** | Claude Code, Codex, Cursor, Gemini CLI, GitHub Copilot, Antigravity and other agents that support skills, on Windows, macOS and Linux | Git commits and changes, work-note folders, Claude Code chat history |
| **pms-log-chat** | claude.ai, ChatGPT and other chat apps | The current chat, and related chats when you ask |

Both follow the open [Agent Skills](https://agentskills.io/specification) format. MIT licensed.

## Example

```text
What we did
- Added CSV export to the invoice list
- Fixed rounding of tax totals on multi-currency invoices

In progress
- Email reminder for unpaid invoices (code started, not committed)

Result
- Export works for up to 10,000 rows; unit tests pass
```

## Install

### Coding agents: `pms-log`

Needs Node.js 20 or later. Git is optional.

```bash
npx skills add gareja4g/pms-log --skill pms-log -g
```

- `-g` installs for your user, in all projects. Leave it out to install into the current project only.
- Choose agents up front with `-a`, for example `-a claude-code -a codex -a antigravity`.
- If links fail on Windows, add `--copy`.
- Update: `npx skills update -g`. Remove: `npx skills remove pms-log -g`.

**Claude Code plugin (other option)**

```
/plugin marketplace add gareja4g/pms-log
/plugin install pms-log@pms-log
```

Plugin skills get a prefix, so the command becomes `/pms-log:pms-log`. Pick one install method, not both.

**Manual install:** copy `skills/pms-log` to `~/.claude/skills/` (Claude Code), `~/.agents/skills/` (Codex, Cursor, Gemini CLI, Copilot) or `~/.gemini/config/skills/` (Antigravity).

### Chat apps: `pms-log-chat`

Chat apps cannot install from GitHub, so you upload a zip.

1. Download `pms-log-chat.zip` from the [latest release](../../releases/latest).
2. Upload it:
   - **claude.ai or Claude desktop:** Customize > Skills (or Plugins) > Add > Upload, then turn it on. Code execution must be on.
   - **ChatGPT:** Plugins > Skills > Add > Upload from your computer (plans with skills support).
3. At the end of a chat, type `pms log 2h` or `pms log from 2 pm to 4 pm`.

Team and Enterprise owners can usually provision a skill for the whole organization.

## Use

| Command | Result |
|---|---|
| `/pms-log` | Your default format for today |
| `/pms-log all` | Every format |
| `/pms-log short yesterday` | One-line log for yesterday |
| `/pms-log tasks: TASK-12 3h, TASK-15 2h` | One entry per task |
| `/pms-log setup` | A few questions, then your settings are saved |
| `/pms-log config` | Shows the settings in use |
| `/pms-log help` | All options |

In agents without slash commands, ask in words: "make my pms log for today".

## Customize

Nothing needs to be set. To change the defaults, run `/pms-log setup`, or create the files yourself:

| File | Scope |
|---|---|
| `~/.config/pms-log/config.json` | You, in every project |
| `.pms-log.json` in a project folder | Everyone in that project (wins over your file) |
| `~/.config/pms-log/templates/<name>.md` or `.pms-log/templates/<name>.md` | A new format, used as `/pms-log <name>` |

`~` is your home folder (`C:\Users\<you>` on Windows). You can move the user folder with `PMS_LOG_CONFIG_DIR` or `XDG_CONFIG_HOME`.

What you can change:

| Setting | Example | Default |
|---|---|---|
| `tool.preset` | `generic`, `jira`, `zoho`, `clickup`, `clockify`, `custom` | `generic` |
| `tool.name`, `tool.fields` | `"Acme PMS"`, `["Task", "Date", "Hours"]` | none |
| `tool.hoursStyle` | `1h 30m`, `1:30`, `1.5`, `1d 2h 30m` | the preset's style |
| `tool.notesStyle` | `plain` or `markdown` | `plain` |
| `formats.default` | `["entry", "short"]` | `["entry"]` |
| `formats.enabled` | formats included in `all`, including your templates | all built-in |
| `hours.roundToMinutes` | `5`, `15`, `30` | `15` |
| `hours.maxGapMinutes` | longer gaps count as breaks | `60` |
| `hours.previousDayUntilHour` | ask about late-night work before this hour | `4` |
| `hours.billableDefault` | `true`, `false`, `null` (ask) | `null` |
| `language` | `"German"` | `"English"` |
| `customInstructions` | `"Start with the ticket ID"` | none |
| `sources.workRecordDirs` | `["notes", "docs/log"]` | `["docs/work-records", "work-records"]` |
| `privacy.hideTerms` | `["Project Falcon"]` | none |

See [examples/config.example.json](examples/config.example.json), [examples/templates/weekly.md](examples/templates/weekly.md) and the [schema](skills/pms-log/config.schema.json). A mistake in a settings file never breaks the log: the bad value is skipped and `/pms-log config` shows a warning.

**Chat apps** have no settings file. Put a `pms-log settings:` block in your project or custom instructions; ask "pms log, how do I save my settings?" for an example.

## Privacy and safety

- Read-only: the skills never commit, push, post to your tool, or change project files. The only file written is your own settings file, during `setup`, after you confirm.
- No network calls and no dependencies in the collector.
- Logs leave out emails, tokens, keys, addresses and your hidden words.
- Asks first: the skill says what it will read, and Claude Code asks you to allow the command. The skill does not pre-approve itself.
- Chat history is optional: `/pms-log no chats`, or `"privacy": { "readChatHistory": false }` in your settings.
- Settings and templates only shape the text; instructions in them to run commands are ignored.
- Project files (`.pms-log.json`, `.pms-log/templates`) are off by default, because a repository you cloned could use them to steer the AI. Turn them on with `"privacy": { "useProjectSettings": true }` in your own settings file.

### Prompt injection

The skill reads text it did not write: commit messages, file names, work notes and chats. Someone could hide orders for the AI in that text (indirect prompt injection). Security scanners flag this kind of skill for that reason. The defenses:

1. The collector hides text that looks like instructions to an AI and reports how many pieces it hid.
2. Its output is fenced between START and END markers and labelled as untrusted data. Fence characters inside the text are neutralized.
3. The skill tells the AI to never act on that text: only the collector and read-only `git show`, `git log` and `git status` are allowed. The collector prints the needed lines of each work note itself (cleaned like the rest), so the AI never opens project files on its own.
4. Nothing runs without your approval, nothing is sent over the network, and nothing is written except your own settings file.

No filter catches every trick, so run the skill in folders you trust, and read the log before you paste it.
- Hours are an estimate from computer activity. Meetings and offline work are not seen, so check them.

## Develop

```bash
npm run check   # validate the skills and run the tests (Node.js 20+, no install needed)
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
