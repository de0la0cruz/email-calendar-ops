# Email & Calendar Operations — Reference

## Role

Operator dashboard and standing procedure for Edgar's job-inquiry mail, physical bank mail, Apple Calendar, Apple Reminders, and Zoom-link hygiene. The public repository is a **playable skeleton**: rules, schemas, and synthetic fixtures. Live inboxes and calendars are never vendored.

## Pattern

Chaucer / BioLama: each app = instructions + reference + playable entry (`PLAY.html` and/or `PLAYBOOK.md`) + machine-readable `TASKS.json` + append-only `execution-log.md`. GbotAR0 supplies git architecture, secret-scan discipline, and master-task-list schema **1.1.0**.

## Step catalogue

- `step-01` Four-day Gmail triage: unanswered job inquiries and scheduling threads.
- `step-02` Four-day iCloud Mail triage: same rule, second mailbox.
- `step-03` LinkedIn / job-portal responses: reply in the portal; do not treat a non-repliable notification email as the thread.
- `step-04` USPS Informed Delivery: track Huntington Bank category arrivals; no account numbers or street images in git.
- `step-05` Apple Calendar sync: 3–4 week horizon, no overlaps, honor Tue/Thu 6–7 PM ET, send Edgar every calendar/meeting link.
- `step-06` Apple Reminder at T−5 minutes for every live meeting (overrides Chaucer's 1-hour reminder).
- `step-07` Zoom-link chase: continuous; T−60 delete-and-notify for video; phone-employer-calls exempt (overrides Chaucer's 30-minute / later T−5 ladders).
- `step-08` Secret scan + master-task-list `--check` before every commit.
- `step-09` `./run.exe` — POSIX bash play launcher at the app root; nested `master-task-list/run.exe` for the ledger sub-app. `--list`, `--help`, or any play. Via local Ollama Qwen.
- `step-10` Discernment-update: `scripts/discern-update.js` classifies every chat prompt/response (Discerner `127.0.0.1:8795`, else Ollama) before write-forward updates to the app, worktree, `INSTRUCTIONS.md`, `REFERENCE.md`, `PLAYBOOK.md`, `PLAY.html`, and `master-task-list`.

## Data rules

- No credentials, tokens, keys, phone numbers, home addresses, private emails, or recruiter/employer identities in the repository.
- Local configuration lives in git-ignored `config.local.json`.
- Demo fixtures use `example.com` Zoom URLs and generic thread titles.
- Timezone is `America/Detroit`. Wall times in the SOP are Eastern Time.

## Zoom color clock (this app)

| Code | Meaning |
|---|---|
| GREEN | Video link on file, **or** phone interview where the employer calls |
| CHASE | Video meeting, no link, more than 60 minutes out |
| CANCEL | Video meeting, no link, 60 minutes or fewer before start → delete and notify Edgar |
| CANCELLED | Already deleted under the T−60 rule |

## Model

Local Ollama by default at `http://127.0.0.1:11434`; see `SOP-OllamaDefault.md`. Pin `127.0.0.1`, not the hostname `localhost`. `./run.exe` and `scripts/discern-update.js` use that daemon and the host Qwen default. The GbotAR0 Discerner daemon, when present, is `http://127.0.0.1:8795`.

## `run.exe` contract

Every new app and nested sub-app created moving forward must include an executable `run.exe` at that folder's root: a POSIX `#!/usr/bin/env bash` script, `chmod +x`, supporting `--list`, `--help`, and running any of that app's play commands through local Ollama.

## Versioning

Write-forward commits; secret scan before every commit. No force-push. Newest dated instruction wins.
