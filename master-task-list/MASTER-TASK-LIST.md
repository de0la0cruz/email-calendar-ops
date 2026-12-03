# Email & Calendar Operations — Master Task List

Schema 1.1.0 · updated 2026-12-03 10:34 AM ET · write-forward only (no undo, zero deletions) · Git tree: `master-task-list/` in this public repository.

Sections: **1. Numbered Master Task List** (below) · **2. Modus Operandi** → [modus-operandi.md](modus-operandi.md) · **3. SOPs** → [sops.md](sops.md) · **Reapportionment** → [reapportionment.md](reapportionment.md). Root SOP / MO: [SOP.md](../SOP.md), [MODUS-OPERANDI.md](../MODUS-OPERANDI.md).

## Gleaning window
- **8-hour window:** 2026-12-03 public-repo stand-up (synthetic fixtures only)
- **Longest bound (winner):** this repository construction session; no private mailbox or calendar store was ingested
- **Messages gleaned (observed):** 0 private messages; demo board uses synthetic threads only
- **Actions gleaned (observed):** public tree created: dashboard, SOP, modus operandi, eight numbered tasks, secret-scan
- **Caveats:** No live Gmail, iCloud Mail, USPS, or Apple Calendar payloads are stored in git. Demo Zoom URLs use example.com. Hard blocks are labeled by time, not by personal names.

## 1. Numbered Master Task List
9 tasks · 7 flagged parallel · 0 done.

| # | Task | Status | Owner | Dependencies | Parallel | Lane | Slots | Last updated (ET) |
|---:|---|---|---|---|---|---|---:|---|
| 1 | [Gmail triage last 4 days](tasks/001-gmail-triage-last-4-days.md) | in-progress | EmailOps | — | yes | P0 | 1 | 2026-12-03 9:00 AM ET |
| 2 | [iCloud Mail triage last 4 days](tasks/002-icloud-mail-triage-last-4-days.md) | in-progress | EmailOps | — | yes | P0 | 1 | 2026-12-03 9:00 AM ET |
| 3 | [USPS Huntington Bank mail tracking](tasks/003-usps-huntington-bank-mail-tracking.md) | queued | EmailOps | — | yes | P1 | 1 | 2026-12-03 9:00 AM ET |
| 4 | [Apple Calendar sync no overlaps](tasks/004-apple-calendar-sync-no-overlaps.md) | in-progress | EmailOps | 1, 2, 7 | no | P1 | 1 | 2026-12-03 9:00 AM ET |
| 5 | [Apple Reminders T minus 5](tasks/005-apple-reminders-t-minus-5.md) | queued | EmailOps | 4 | no | P1 | 0 | 2026-12-03 9:00 AM ET |
| 6 | [Zoom-link chaser T minus 60](tasks/006-zoom-link-chaser-t-minus-60.md) | in-progress | EmailOps | 4 | yes | P0 | 0 | 2026-12-03 9:00 AM ET |
| 7 | [Portal and LinkedIn responses](tasks/007-portal-and-linkedin-responses.md) | queued | EmailOps | — | yes | P0 | 0 | 2026-12-03 9:00 AM ET |
| 8 | [Public repo and SOP maintenance](tasks/008-public-repo-and-sop-maintenance.md) | in-progress | EmailOps | — | yes | P2 | 0 | 2026-12-03 9:00 AM ET |
| 9 | [run.exe and discernment-update hook](tasks/009-run-exe-and-discernment-update-hook.md) | in-progress | EmailOps | — | yes | P2 | 0 | 2026-12-03 10:34 AM ET |

### Verified notes
- **1. Gmail triage last 4 days** — Sweep Gmail for the last 4 days. Reply to every unanswered job inquiry and scheduling email. Synthetic demo threads ship in PLAY.html; live mail stays behind git-ignored config.
- **2. iCloud Mail triage last 4 days** — Same 4-day unanswered rule on iCloud Mail. Parallel with Gmail because the mailboxes are disjoint; do not paste private bodies into git.
- **3. USPS Huntington Bank mail tracking** — Track USPS Informed Delivery pieces in the Huntington Bank category. Expected vs arrived. No account numbers, street addresses, or scan images in this repository.
- **4. Apple Calendar sync no overlaps** — 3–4 week horizon. No overlapping meetings (overrides Chaucer's temporary double-book rule). Hard block Tue/Thu 6–7 PM ET. Send Edgar the calendar/meeting link for every meeting created.
- **5. Apple Reminders T minus 5** — One Apple Reminder five minutes before every live meeting. Overrides Chaucer's 1-hour reminder rule. Past meetings do not get a new reminder.
- **6. Zoom-link chaser T minus 60** — Chase Zoom links continuously. If a video meeting still lacks a Zoom link 1 hour before start, delete it and notify Edgar (overrides Chaucer's 30-minute / later T−5 ladders). Phone interviews where the employer calls you are exempt.
- **7. Portal and LinkedIn responses** — Reply to LinkedIn InMail and job-portal threads. A non-repliable notification email is not the thread — open the portal. Tag [BLOCK:PORTAL] when a browser pass is required.
- **8. Public repo and SOP maintenance** — Keep SOP.md, MODUS-OPERANDI.md, GIT-TREE.md, and this ledger in sync. Run append-task.js --check and scripts/secret-scan.sh before every commit. No PII, no secrets.
- **9. run.exe and discernment-update hook** — POSIX run.exe at app root and nested sub-apps; discern-update.js via Discerner :8795 or local Ollama. Every new app/sub-app must ship run.exe.

## 2. Modus Operandi
- **Write-forward only, no undo.** Move forward; never destroy the path behind. Status changes append a history row.
- **Secret-pattern scan before every commit.** scripts/secret-scan.sh must exit 0. Hits halt the commit. No tokens, keys, .env, phones, or personal emails.
- **Double-ledger every action.** execution-log.md plus a master-task-list history entry. Authored is not executed.
- **Block tags instead of silent stalls.** When a path cannot be written, file [BLOCK:…] with a non-secret reason.
- **Newest dated instruction wins.** This app's T−5 reminder, T−60 Zoom cancel, and no-overlap calendar rules supersede older Chaucer ladders.
- **Zero fabrication.** Never invent GREEN or LIVE. Report only observed statuses and hashes.
- **run.exe on every app and nested sub-app.** POSIX #!/usr/bin/env bash, chmod +x, --list / --help / direct plays via local Ollama Qwen. Required at every new app and nested sub-app root.
- **Discern then file.** Every chat prompt/response is classified by scripts/discern-update.js (Discerner 127.0.0.1:8795 or Ollama fallback) before write-forward updates.

Full text: [modus-operandi.md](modus-operandi.md)

## 3. SOPs
- **Email & Calendar Operations SOP** (SOP.md (repo root)) — 4-day Gmail/iCloud/portal triage; USPS Huntington tracking; no-overlap Apple Calendar; T−5 reminders; T−60 Zoom auto-cancel with phone-employer-calls exempt.
- **Modus Operandi** (MODUS-OPERANDI.md (repo root)) — Write-forward git, secret scan, double-ledger, block tags, BioLama playable contract.
- **Ollama default** (SOP-OllamaDefault.md (repo root)) — Local inference at http://127.0.0.1:11434; pin 127.0.0.1 not localhost.
- **Git architecture (sibling, not copied)** (GbotAR0 SOP-GitArchitecture.md (external pointer)) — Separate repos, no force-push, GbotAR0-only credentials, AGNG2 quarantine stays out of this tree.
- **Discernment-update** (DISCERNER.md (repo root)) — Classify every chat prompt/response via Discerner :8795 or local Ollama; write-forward filing only.

Full text: [sops.md](sops.md)
