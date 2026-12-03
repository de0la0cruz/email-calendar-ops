# Email & Calendar Operations — Instructions

> **THEME:** Nothing unanswered in four days; nothing double-booked; nothing without a reminder; no video meeting without a Zoom link at T−60.
> **MOTIF:** Newest dated rule wins. Chaucer's older 1-hour reminder, 30-minute Zoom delete, and temporary double-book rules are superseded here.

**App slug:** `email-calendar-ops` · **Pattern:** Chaucer 6-file playable skeleton + runnable dashboard · **Timezone:** America/Detroit.

## Prerequisites

- Git, a browser, and Node 16+ (for the local server, `run.exe`, `append-task.js`, and the discernment hook).
- Local Ollama daemon at `http://127.0.0.1:11434` (see `SOP-OllamaDefault.md`) for play briefs and discernment. The dashboard itself still opens offline.
- Live mail/calendar/USPS credentials stay in a **git-ignored** `config.local.json` on the operator's machine. This public repo ships synthetic fixtures only.

## Play it

1. `./run.exe --list` to see every play. `./run.exe serve` (or `npm start`) and open `http://127.0.0.1:43173`, **or** open `PLAY.html` in a browser (offline). Nested sub-app: `master-task-list/run.exe --list`.
2. Work the **Mail triage** tab: last 4 days of Gmail, iCloud Mail, LinkedIn, and job-portal threads. Reply to every unanswered job inquiry and scheduling email.
3. Check **USPS / bank mail** for Huntington Bank category arrivals via Informed Delivery. Mark arrived only when the physical piece is in hand.
4. On **Calendar**, schedule across the next 3–4 weeks. The engine refuses overlaps and the Tue/Thu 6–7 PM ET hard block. After every booking, send Edgar the calendar/meeting link.
5. On **T−5 reminders**, create an Apple Reminder five minutes before every live meeting.
6. On **Zoom chaser**, keep chasing missing video links. At one hour before start with no link, delete the meeting and notify Edgar. Phone interviews where the employer calls you are GREEN by arrangement — never deleted for a missing link.

## CLI

```bash
./run.exe --help
./run.exe --list
./run.exe gmail
./run.exe zoom
./run.exe hygiene
./run.exe discern --prompt "…" [--response "…"]
master-task-list/run.exe --list
master-task-list/run.exe check
node master-task-list/append-task.js --check
node master-task-list/append-task.js --add --title "…" --status queued --lane P0
node master-task-list/append-task.js --update 3 --status in-progress --note "verified evidence"
node master-task-list/append-task.js --regen
node scripts/discern-update.js --prompt "…"
./scripts/secret-scan.sh
```

`run.exe` is a POSIX `#!/usr/bin/env bash` script (`chmod +x`), named `run.exe` so every app and nested sub-app uses the same entry. Plays run through local Ollama (host Qwen default). `--list` and `--help` do not need the daemon.

**Standing rule.** Every new app and nested sub-app created moving forward must include its own `run.exe` at that folder's root.

`--commit` (optional) stages only `master-task-list/` and makes a local commit. It never pushes or force-pushes.

## Guardrails

- Write-forward: every run appends; nothing is overwritten or deleted.
- Every chat prompt/response that would change this app is run through `scripts/discern-update.js` (Discerner at `http://127.0.0.1:8795`, else local Ollama) before files are updated.
- Secret-pattern scan of staged paths must come back clean before every commit.
- Any external act (sending mail, posting, publishing) needs explicit owner approval.
- Never invent GREEN or LIVE. Report only observed statuses.
- Stop and escalate to Edgar on: deletions of real calendar events outside the T−60 Zoom rule, payments, credentials, force-push, or anything that would write private mail into git.
