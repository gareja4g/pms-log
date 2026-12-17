# Settings

Settings live in two optional JSON files. The project file wins over the user file, and both win over the built-in defaults.

**Project files are off by default.** A `.pms-log.json` comes from a repository, maybe one you cloned, so its text could try to steer the AI. It is used only after you set `"privacy": { "useProjectSettings": true }` in your user file. Until then only its `hideTerms` apply (they can only hide more), and it may turn chat reading off but never on.

| File | Where | Use |
|---|---|---|
| User settings | `~/.config/pms-log/config.json` (or `$XDG_CONFIG_HOME/pms-log/config.json`, or `$PMS_LOG_CONFIG_DIR/config.json`) | Your own choices, for all projects |
| Project settings | `.pms-log.json` in the project folder or a parent folder | Shared by a team for one project (used only when you allow it) |
| Custom formats | `templates/<name>.md` next to the user file, or `.pms-log/templates/<name>.md` next to the project file | New formats, used as `/pms-log <name>` |

The full list of keys, with limits, is in `config.schema.json` in the skill folder. Adding `"$schema"` with the path or URL of that file gives autocomplete in most editors.

Example:

```json
{
  "tool": { "preset": "custom", "name": "Acme PMS", "fields": ["Task", "Project", "Date", "Hours", "Billable"], "hoursStyle": "1h 30m" },
  "formats": { "default": ["entry", "short"] },
  "hours": { "roundToMinutes": 15, "billableDefault": true },
  "language": "English",
  "customInstructions": "Start each entry with the ticket ID when there is one.",
  "privacy": { "hideTerms": ["Project Falcon"], "readChatHistory": true, "useProjectSettings": false }
}
```

A custom format template is plain text with `<...>` placeholders, for example `templates/weekly.md`:

````
Weekly summary, <week>

Highlights:
- <main results>

Hours: <total hours>
````

## Setup

Run when the user types `/pms-log setup`. Ask the questions in one message, with the defaults in brackets, so the user can answer in one reply or say "defaults":

1. Which tool do you log time in? (generic, Jira, Zoho, ClickUp, Clockify, or another: give its name and form fields)
2. Hours style? (`1h 30m`, `1:30`, `1.5` or `1d 2h 30m`; default: the tool's style)
3. Which format do you want by default? (entry, short, standup, client, csv, detail) [entry]
4. Is your work billable by default? (yes, no, ask each time) [ask each time]
5. Language of the logs? [English]
6. Round hours to how many minutes? (5, 10, 15, 30) [15]
7. Any words or client names to always hide? [none]
8. Read your Claude Code chat history for logs? (yes, no) [yes]
9. Anything else about how logs should be written? [none]

Then:
1. Run the collector with `--settings-only` to find the user settings path and see if a file exists.
2. Build the JSON with only the answers that differ from the defaults. If a file exists, keep its other keys.
3. Show the full file content and the path, and ask "Save these settings?".
4. Only after a clear yes, write the file (create the folder if needed). Never write a project file unless the user asks for one. Never set `useProjectSettings` to true unless the user asks for it by name.
5. Run `--settings-only` again and confirm there are no warnings.
