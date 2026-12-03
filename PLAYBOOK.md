# PLAYBOOK — Email & Calendar Operations

| Card | Trigger | Play |
|---|---|---|
| ECO-1 Four-day mail | Start of shift, or any new inbound | Sweep Gmail **and** iCloud Mail for the last 4 days. Queue every unanswered job inquiry and scheduling thread. Include LinkedIn InMail and job-portal messages. Reply; do not leave "queued" as a substitute for a send. |
| ECO-2 Portal exception | Notification email is non-repliable | Open the portal (LinkedIn / job board) and reply there. A no-reply notification is not the thread. |
| ECO-3 USPS Huntington | Informed Delivery digest | Log expected financial-institution pieces in the Huntington Bank category. Mark arrived only when the physical mail is in hand. Never commit scans, account numbers, or street images. |
| ECO-4 Book | Employer proposed a time, or Edgar asked to schedule | Find a non-overlapping slot on the 3–4 week horizon. Honor Tue/Thu 6–7 PM ET, Wednesday-from-11 AM, 15-minute gaps. **No double-booking.** Create the Apple Calendar event, then send Edgar the calendar/meeting link. |
| ECO-5 Reminder | Meeting created or backfilled | Create one Apple Reminder **5 minutes before** start. Overrides Chaucer's 1-hour reminder. Past meetings get the calendar event only. |
| ECO-6 Zoom chase | Any video meeting without a link | Chase continuously (email, portal, thread). If a link lands, put it on the event **and** send Edgar the link itself. If still missing at **T−60**, delete the meeting and notify Edgar. |
| ECO-7 Phone exempt | Mode = employer calls you | GREEN by arrangement. Do not cancel for a missing Zoom link. Still book the calendar event and T−5 reminder. |
| ECO-8 Ledger | Any booking, reply, cancel, or arrival | Double-ledger: `execution-log.md` **and** `master-task-list` (`append-task.js --update`). Block-tag `[BLOCK:…]` when work cannot proceed. |
| ECO-9 Commit | Dirty tree | `./scripts/secret-scan.sh` then path-scoped commit. Never force-push. `--check` must pass. |
| ECO-10 Play launcher | Need a play command | `./run.exe --list` then `./run.exe <play>`. Nested ledger: `master-task-list/run.exe`. Every new app and nested sub-app ships its own `run.exe` (POSIX bash, `chmod +x`, Ollama Qwen). |
| ECO-11 Discern | Any chat prompt/response that might change the app | `./run.exe discern --prompt "…"`. Daemon `127.0.0.1:8795` else local Ollama. File write-forward into `discerner/` and, with `--apply`, into `INSTRUCTIONS.md` / `REFERENCE.md` / `PLAYBOOK.md` / `PLAY.html` / `master-task-list`. Never delete. |

Statuses: `blocked · awaiting-approval · in-progress · for-review · held · queued · done`.
Priority: P0 mail + Zoom + hard blocks, then P1 calendar/reminders/USPS, then P2 public-repo hygiene.
