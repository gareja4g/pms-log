# Log formats

Text in `<...>` is replaced. `[fill in]` stays for the user. Write hours in the user's hours style. A custom format from the user's preferences with the same name replaces a layout below.

## 1. `entry`: time entry notes (default)

First give the form fields of the user's tool preset (see presets.md) as one line outside the block, then the notes block, which can be pasted into the notes box as it is:

> **Entry 1.** Task: `<suggested task title>` [pick the matching task] | Date: <date> | Hours: [fill in] | Billable: [fill in]

```text
What we did
- <research or work done, in plain words>
- <options compared, documents reviewed>

Findings
- <main finding, limit or risk>
- <recommendation or decision>

Next
- <next step named in the chat>
```

- Drop "[pick the matching task]" when the user gave the task name.
- Leave out "Findings" or "Next" when there is no evidence for it.
- Plain notes (default): plain `- ` bullets and headings without Markdown signs, because rich text boxes may show `**` as plain characters. Use Markdown only when the user's preferences say so.
- When Billable is `[fill in]`, remind the user to set it.

## 2. `short`: one line

One line per task, at most 150 characters.

```text
<Topic>: <main result>, <second result>. <Status: Done or In progress>
```

## 3. `standup`

```text
Done (<date>):
- <item>

Next:
- <item named in the chat, or [fill in]>

Blockers:
- <item with evidence, or [fill in]>
```

No evidence of blockers is not the same as "None", so use `[fill in]`.

## 4. `client`: client-friendly summary

No internal tools, no prompts, no mention of Claude or AI unless the user asks. Say what is clearer or decided for them and what happens next.

```text
Progress update, <date>

<One sentence with the main result.>

Completed:
- <finding or decision that helps them>

Next:
- <item>
```

Do not promise dates. Do not present research as a finished integration.

## 5. `csv`: timesheet

Use a Markdown table instead if the user asks for a table. One row per task.

```csv
Date,Project,Task,Description,Hours,Billable,Status
2026-12-17,"<project>","<task>","<one sentence>",,,Completed
```

- Hours as a decimal number (1.5). If it is an estimate, say so under the block. Leave unknown Hours and Billable empty so the file still imports.
- Put text in double quotes and write `"` inside text as `""`. If a value starts with `=`, `+`, `-` or `@`, reword it, because a spreadsheet may run it as a formula.

## 6. `detail`: technical log

```text
Task: <name>
Topic: <integration or area researched>
Date: <YYYY-MM-DD>
Status: <Completed | In progress>

Work done:
- <research item>

Options compared: <list, or "None">
Decision / recommendation: <text, or "Not decided yet">
Sources checked: <official docs named in the chat, or "No sources recorded">
Risks and limits found: <items, or "None recorded">
Open questions: <items, or "None recorded">
Time: <hours, with "(estimate)" when not given by the user, or [fill in]>
```

For tool-specific fields, hours styles and paste tips, see presets.md.
