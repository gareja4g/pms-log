# Help text

Show everything below this line as it is.

**PMS log for chats** turns the work in this chat into time logs. Just ask in your own words. Every part is optional.

**Formats**

| Type | You get |
|---|---|
| `pms log` | Time entry notes for this chat, then a question about other formats |
| `pms log all` | All 6 formats at once |
| `pms log short` | One line per task |
| `pms log standup` | Done, next, blockers |
| `pms log client` | Simple summary for the client |
| `pms log csv` | Timesheet rows for a spreadsheet |
| `pms log detail` | Options, decision, sources, risks, open questions |

**Time**

| Type | Result |
|---|---|
| `pms log 2h 30m billable` | Uses your hours and billable status |
| `pms log from 2 pm to 4:30 pm` | Calculates the hours |
| `pms log` with no time | Hours left as [fill in], and you are asked |

**Which chats**

| Type | Result |
|---|---|
| `pms log` | This chat only |
| `pms log, include my other chats about the payment integration today` | This chat plus related chats, if chat search is turned on |
| `pms log tasks: TASK-12 2h, TASK-15 1h` | One entry per task |
| `pms log, also add: 30 min vendor call` | Adds work the AI cannot see |

**Your preferences**

Put a `pms-log settings:` block in your project instructions or custom instructions, so every log uses your tool, hours style, language and formats. Ask "pms log, how do I save my settings?" for an example.

**Good to know**
- Run it at the end of the chat, so all the work is included.
- The AI cannot see time spent outside the chat, so give your hours or a start and end time.
- It only writes text. It never posts to your tool.
