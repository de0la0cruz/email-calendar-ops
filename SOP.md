# SOP — Email & Calendar Operations (Effective 2026-12-03)

**Authority.** Consolidated operating procedure for Edgar de la Cruz. Merges Chaucer's meeting / Zoom-link doctrine (`SOP-CONSOLIDATED` / Interview Calendar & Reminder SOP) with the **updated rules in this app**. Where an older Chaucer or GbotAR0 entry conflicts, this newer dated entry wins. Operating mode: write-forward only, maximum rigor, no undo, zero deletions. Never force-push.

Timezone for every clock in this SOP: **America/Detroit** (Eastern Time).

## 0. What this SOP governs

1. Job-inquiry and scheduling mail (Gmail, iCloud Mail, LinkedIn, job portals).
2. Physical mail arrivals in the Huntington Bank category via USPS Informed Delivery.
3. Apple Calendar bookings on a 3–4 week horizon.
4. Apple Reminders attached to those bookings.
5. Zoom-link chase and auto-cancel for video meetings.

Live credentials never enter git. This public tree holds rules, schemas, and synthetic fixtures.

## 1. Four-day mail triage (NEW standing rule)

Check the **last 4 days** of **Gmail and iCloud Mail**.

- Respond to **all unanswered job inquiries and scheduling emails**.
- Include **LinkedIn InMail** and **job-portal** threads. If the mailbox only holds a non-repliable notification, open the portal and reply there.
- An interview or screen is not "handled" until the reply is sent (or Edgar explicitly parks it) **and** the thread is marked on the board.
- Do not paste private bodies, phone numbers, or employer identities into this repository. Log a non-secret summary plus a content hash or local pointer.

## 2. USPS Informed Delivery — Huntington Bank category (NEW standing rule)

- Watch USPS Informed Delivery for pieces in the **Huntington Bank** category (statements and other financial-institution mail).
- Track **expected vs arrived**. Mark arrived only when the physical piece is in hand.
- Never commit Informed Delivery images, account numbers, or street addresses.

## 3. Apple Calendar — no overlaps (OVERRIDES Chaucer)

Chaucer's 2026-11-30 "double-book until we have a Zoom link" rule is **rescinded** for this app.

- **No overlapping meetings** on Apple Calendar. A link-pending video hold does **not** share a slot.
- Hard blocks are never double-booked. Standing hard block: **Tue/Thu 6–7 PM ET**.
- Interviews sit at least **15 minutes** apart.
- Default length is **60 minutes** unless the other party set a different length.
- Availability for employer-offered slots: weekdays **9 AM–5 PM ET**; **Wednesdays from 11 AM**; Edgar may work until 9 PM ET for owner-initiated work, but do not offer employer slots past 5 PM without his word.
- Schedule across the **next 3–4 weeks**. Do not leave the horizon empty when unanswered scheduling mail exists.
- Default interview calendar: iCloud (never a local-only or Google-only event as the system of record).

## 4. Send Edgar the calendar / meeting link (NEW standing rule)

For **every meeting created**, send Edgar the **calendar link and/or meeting link** in the operator channel. Do not report "booked" without the link itself.

When a Zoom (or other video) link later arrives on any channel, it goes into the calendar event's location/notes **immediately**, and Edgar is alerted **with the link itself**, never just "a link arrived."

## 5. Apple Reminder at T−5 minutes (OVERRIDES Chaucer)

Chaucer's "one iPhone reminder one hour before" rule is **rescinded** for this app.

- Create **one Apple Reminder per live meeting**, due **5 minutes before** start, high priority, titled with the meeting and time.
- Past meetings (historical record) get the calendar event only — no reminder for a time already gone.
- A meeting is not booked until the calendar event **and** the T−5 reminder exist, both read back.

## 6. Zoom-Link Chaser — T−60 auto-cancel (OVERRIDES Chaucer)

Chaucer's ladders used a 30-minute delete (later a T−5 delete) and allowed double-booking while a link was pending. **This app:**

1. Chase Zoom links **continuously** from booking (reach out 72–48 hours out and keep chasing).
2. If a **video** meeting still lacks a Zoom link **1 hour before start**, **delete the meeting and notify Edgar**.
3. If a link is present at T−60, **proceed**.
4. **Exempt:** phone interviews where **the employer calls you**. Those are GREEN by arrangement — never deleted for a missing link.
5. Before deleting, verify the employer's own thread (email / portal / text) for a link or phone arrangement that never reached the calendar. If one is found, update the event instead and mark it GREEN.

Color clock used by the dashboard:

| Code | When |
|---|---|
| GREEN | Link on file, or phone-employer-calls |
| CHASE | Video, no link, more than 60 minutes out |
| CANCEL | Video, no link, ≤ 60 minutes to start → delete + notify |
| CANCELLED | Already deleted under this rule |

## 7. Bookkeeping (double-ledger)

Each reply, booking, reminder, cancel, or mail arrival is logged the moment it lands:

- `execution-log.md` (this tree, append-only)
- `master-task-list/` via `append-task.js --update` (history appends; nothing is deleted)

No booking counts as done until both ledgers exist. Use `[BLOCK:…]` tags from `GIT-TREE.md` when a path cannot be written.

## 8. Public-repo hygiene

- Secret-pattern scan before every commit (`./scripts/secret-scan.sh`).
- `node master-task-list/append-task.js --check` must pass when the ledger changed.
- GbotAR0 / AGNG2 credentials are never used here. No `AG_NG_GITHUB_TOKEN`. No force-push.

## 9. Local model default

Autonomous classification or drafting on a host that runs GbotAR0/Chaucer-style local inference uses `http://127.0.0.1:11434` per `SOP-OllamaDefault.md`. `./run.exe` plays and `scripts/discern-update.js` use the same daemon and the host Qwen default. A cloud model is an exception that requires Edgar's explicit instruction for that run.

## 10. `run.exe` on every app and nested sub-app (NEW standing rule, 2026-12-03)

Every new app and nested sub-app created moving forward **must** include an executable `run.exe` at that folder's root.

- POSIX script: `#!/usr/bin/env bash`, `chmod +x`, filename `run.exe`.
- Supports `--list`, `--help`, and running any of that app's play commands directly.
- Play commands run via local Ollama at `http://127.0.0.1:11434`, defaulting to that host's Qwen model.
- This tree ships `./run.exe` (Email & Calendar Operations) and `master-task-list/run.exe` (ledger sub-app).

## 11. Discernment-update (NEW standing rule, 2026-12-03)

Every chat prompt and response that would change this app is **actively discerned**, not passively logged. Implementation: `scripts/discern-update.js` + `DISCERNER.md`, modeled on GbotAR0's Discerner Protocol.

1. Prefer the Discerner daemon at `http://127.0.0.1:8795`.
2. If it is down, classify through local Ollama (`http://127.0.0.1:11434`).
3. File write-forward into `discerner/events/` and `discerner/classifications/`.
4. Decide whether and how to update the app, worktree, `INSTRUCTIONS.md`, `REFERENCE.md`, `PLAYBOOK.md`, `PLAY.html`, and `master-task-list`. `--apply` appends only.
5. Low-confidence work is `(c) hold-skip`. Never invent GREEN or LIVE.

---

*End of SOP. Effective 2026-12-03. Supersedes Chaucer's 1-hour reminder, 30-minute (and later T−5) Zoom deletion points, and temporary double-book rule **for this app**. Sibling documents: `MODUS-OPERANDI.md`, `DISCERNER.md`, GbotAR0 `SOP-GitArchitecture.md`, GbotAR0 `SOP-AppCreationModusOperandi.md`.*
