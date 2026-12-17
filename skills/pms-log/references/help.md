# Help text

Show everything below this line as it is.

**`/pms-log [format] [date] [extra details]`** makes work logs for the current folder. Every part is optional, and the order does not matter.

**Formats**

| Type | You get |
|---|---|
| `/pms-log` | Your default format (time entry notes), then a question if you want the other formats |
| `/pms-log all` | All formats at once |
| `/pms-log entry` | Time entry notes for your tool |
| `/pms-log short` | One line per task |
| `/pms-log standup` | Done, next, blockers |
| `/pms-log client` | Simple summary for the client |
| `/pms-log csv` | Timesheet rows for a spreadsheet |
| `/pms-log detail` | Technical log with commit IDs and checks |
| `/pms-log weekly` | Your own format, if you added a `weekly.md` template |

**Task-wise entries**

| Type | Result |
|---|---|
| `/pms-log tasks: Login page, Invoice export` | One entry per task |
| `/pms-log tasks: Login page 5h, Invoice export 2h 30m` | One entry per task with your hours |
| `/pms-log yesterday tasks: TASK-50 8h, TASK-21 0.5h` | Works with task IDs and any date |

**Dates**

| Type | Period |
|---|---|
| `/pms-log yesterday` | Yesterday |
| `/pms-log last Friday` | A day in words |
| `/pms-log 2026-12-10` | One date (year-month-day) |
| `/pms-log 2026-12-08..2026-12-12` | A date range, one combined log |

**Extra details, in your own words**

| Type | Result |
|---|---|
| `/pms-log entry 6h 30m billable` | Uses your hours and billable status |
| `/pms-log also add: 30 min team meeting` | Adds work it cannot see |
| `/pms-log only the login page work` | Logs only that part |
| `/pms-log csv as a table` | Shows a table instead of CSV |
| `/pms-log no chats` | Uses git and notes only, not your chat history |

**Your settings**

| Type | Result |
|---|---|
| `/pms-log setup` | A few questions, then your settings file is saved (your tool, hours style, default format, language) |
| `/pms-log config` | Shows the settings in use and any problems |

**Good to know**
- Open the project folder first. A parent folder covers all the repositories inside it.
- It only reads, and only after you allow it. It never commits, changes project files or posts to your tool, and sends nothing anywhere.
- Text in commits, notes or chats that tries to give orders to the AI is hidden and never followed.
- Hours are an estimate from computer activity unless you give them. Meetings and offline work are not counted, so always check the number.
