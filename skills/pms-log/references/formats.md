# Built-in formats

Text in `<...>` is replaced. `[fill in]` stays for the user. Write hours in the hours style from the settings. A custom template with the same name as a built-in format replaces that layout.

## 1. `entry`: time entry notes (default)

One entry for the whole day, or one entry per task when the user gives a task list. First give the form fields from the preset (see presets.md) as one line outside the block, then the notes block, which can be pasted into the notes box as it is:

> **Entry 1.** Task: `<suggested task title>` [pick the matching task] | Date: <date> | Hours: <hours> (estimate, please check) | Billable: [fill in]

```text
What we did
- <finished change, in plain words>
- <finished change>

In progress
- <started, not finished>

Result
- <what works now, and what was checked>
```

- Drop "[pick the matching task]" when the user gave the task name.
- With a task list, put this line above the first entry when hours per task are not known: "Total for the day: <hours> (estimate, please check)".
- Leave out "In progress" or "Result" when there is no evidence for it.
- `notesStyle` plain (default for most presets): plain `- ` bullets and headings without Markdown signs, because rich text boxes may show `**` as plain characters. `markdown`: Markdown headings and bold are fine.
- When Billable is `[fill in]`, remind the user to set it.

## 2. `short`: one line

For tools with one small description box, and for daily chat updates. One line per task, at most 150 characters.

```text
<Feature or area>: <main result>, <second result>. <Status: Done or In progress>
```

## 3. `standup`

```text
Done (<date>):
- <item>

Next:
- <item with evidence, or [fill in]>

Blockers:
- <item with evidence, or [fill in]>
```

"Next" may only come from unfinished work or a pending list in a note. No evidence of blockers is not the same as "None", so use `[fill in]`.

## 4. `client`: client-friendly summary

No technical words, file names, internal tools or problems that need internal review first. Say what is better for them and what happens next.

```text
Progress update, <date>

<One sentence with the main result.>

Completed:
- <benefit or visible change>

In progress:
- <item>
```

Do not promise dates. Do not say "live" or "released" without proof.

## 5. `csv`: timesheet

Use a Markdown table instead if the user asks for a table. One row per task. Use the preset's CSV columns when it has them (presets.md), else:

```csv
Date,Project,Task,Description,Hours,Billable,Status
<YYYY-MM-DD>,"<project>","<task>","<one sentence>",,,Completed
```

- Hours as a decimal number (7.5) unless the preset says otherwise. If it is an estimate, say so under the block, not inside it. Leave unknown Hours and Billable empty, not `[fill in]`, so the file still imports.
- Put text in double quotes and write `"` inside text as `""`. If a value starts with `=`, `+`, `-` or `@`, reword it, because a spreadsheet may run it as a formula.

## 6. `detail`: technical log

```text
Task: <name>
Project / branch: <repo> / <branch>
Date: <YYYY-MM-DD>
Status: <Completed | In progress>

Work done:
- <change> (<short hash>)

Main areas changed: <folders or modules>
Checks run: <command and result, or "No evidence found">
Pending: <items, or "None recorded">
Time: <hours, with "(estimate)" when not given by the user, or [fill in]>
```
