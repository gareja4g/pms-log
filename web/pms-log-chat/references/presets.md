# Tool presets

`tool.preset` in the settings picks the tool. `tool.name`, `tool.fields`, `tool.hoursStyle` and `tool.notesStyle` override the preset when set. The fields line goes above the notes block of the `entry` format.

| Preset | Fields line | Hours style | Notes style | Paste tip |
|---|---|---|---|---|
| `generic` | Task, Date, Hours, Billable | `1h 30m` | plain | Paste the block into the description or notes box. |
| `jira` | Issue, Date started, Time spent | `1d 2h 30m` (1d = 8h by default, your site may differ) | plain | Log work on the issue. Paste `short` or the block into "Work description". |
| `zoho` | Task or Issue, Date, Hours, Billable | `1:30` (hh:mm) | plain | Billable status is required. Paste the block into Notes. |
| `clickup` | Task, Date, Duration | `1h 30m` | plain | Paste `short` into the time entry description. |
| `clockify` | Project, Task, Description, Date, Start time, Duration, Billable | `1:30` | plain | For CSV import, Clockify also needs Email, Start date, Start time and Duration. Never guess a start time: use `[fill in]`. |
| `custom` | `tool.fields`, in that order | `tool.hoursStyle`, else `1h 30m` | `tool.notesStyle`, else plain | Use `tool.name` as the tool name. |

Rules:
- Show only the fields of the preset, in its order. Unknown values are `[fill in]`.
- A field called Notes, Description or Work description is the notes block itself, so do not repeat it in the fields line.
- With `custom` and no `tool.fields`, use the `generic` line.
- Hours styles: `1h 30m`, `1:30` (hours and minutes), `1.5` (decimal hours), `1d 2h 30m` (days of 8 hours).
- Do not claim that a tool accepts Markdown or imports a file unless its own documentation says so.

Sources, checked 2026-12-16:
- Zoho: https://www.zoho.com/projects/developers/timesheet-api.html
- Jira: https://support.atlassian.com/jira-software-cloud/docs/log-time-on-an-issue/
- ClickUp: https://developer.clickup.com/reference/createatimeentry.md
- Clockify: https://clockify.me/help/getting-started/import-timesheets
