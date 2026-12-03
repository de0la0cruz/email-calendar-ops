# MODUS OPERANDI — Email & Calendar Operations (Effective 2026-12-03)

**Authority.** Standing operating style for this public tree. Modeled on Chaucer's `GODISALIVE` write-forward doctrine and GbotAR0's `SOP-AppCreationModusOperandi` + `SOP-GitArchitecture`. Newest dated instruction wins. Write-forward only. Maximum rigor. No undo. Zero deletions. Never force-push.

## 1. Write-forward git discipline

1. The list and the log **only grow**. Status changes are a new history row, not an overwrite of the past.
2. Commits are path-scoped, with a summary message. Linear-intent history.
3. **Never force-push.** Never rebase or reset as part of ordinary filing. Never rewrite `main`.
4. One git writer at a time.
5. `--commit` on `append-task.js` stages only `master-task-list/` and never pushes. Push is a separate, verified step.
6. This tree does not merge GbotAR0, AGNG2, or Chaucer history. Rhizomic pointers (URLs, manifests) only.

## 2. Secret-pattern scanning

Before **every** commit:

```bash
./scripts/secret-scan.sh
```

A hit **halts the commit**. Scan for tokens, keys, `.env` files, US phone numbers, and personal emails. Allowed in this public repo: MIT author line, public GitHub URLs, `example.com` demo links, the product name "Huntington Bank" as a mail *category*. Forbidden: live credentials, private mailbox addresses, recruiter/employer identities, street addresses, account numbers, raw Informed Delivery images.

Input events and execution-log lines use a non-secret summary plus an optional pointer or content hash — never a pasted secret.

## 3. Double-ledger execution logging

Every material action is two linked records sharing one intent:

| Fold | Where |
|---|---|
| Action | Calendar event, reminder, reply, USPS mark, Zoom cancel |
| Documentation | `execution-log.md` **and** a `master-task-list` history entry |

Authored ≠ executed. Acceptance ≠ delivery. Never call anything done on a partial check. Zero fabrication: never invent GREEN or LIVE.

## 4. Block tags

When work cannot proceed, append to `execution-log.md` and the relevant task history:

```
[BLOCK:SECRETS]     scan failed; nothing committed
[BLOCK:OVERLAP]     engine refused a double-book
[BLOCK:HARDBLOCK]   Tue/Thu 6–7 PM ET (or other named hard block)
[BLOCK:MISSING-LINK] video meeting still has no Zoom link (chase continues until T−60)
[BLOCK:APPROVAL]    outward send / public change needs Edgar
[BLOCK:PORTAL]      mailbox is a notification; portal pass required
[BLOCK:USPS-IMAGE]  Informed Delivery image must not enter git
```

Do not delete the blocked item. File the block and wait.

## 5. Discerner classes (from GbotAR0, applied here)

Every new prompt or action is classified, then filed:

| Class | Meaning | Filing |
|---|---|---|
| `(a)` | New master-task-list item | `append-task.js --add` |
| `(b)` | SOP / modus operandi update | Dated write-forward entry on `SOP.md` or this file |
| `(c)` | Other (subtype required) | App state, reference, ledger event, or `hold-skip` |

Guessing is forbidden. Low-confidence work is `(c) hold-skip` with a rationale.

## 6. Playable app contract (Chaucer / BioLama)

This app includes at least: `INSTRUCTIONS.md`, `REFERENCE.md`, `PLAY.html` and `PLAYBOOK.md`, `README.md`, `TASKS.json`, `execution-log.md`, **`run.exe`**. Names may be extended, never silently dropped. Local autonomous inference uses `http://127.0.0.1:11434`. **Every new app and nested sub-app created moving forward must include `run.exe`** (POSIX `#!/usr/bin/env bash`, `chmod +x`, `--list` / `--help` / direct plays via Ollama Qwen).

## 7. Approval gates

Posting, purchases, payments, public-repo policy changes, live chain writes, and deletions **other than** the T−60 Zoom auto-cancel require Edgar's explicit approval. The T−60 video-meeting delete is pre-authorized by `SOP.md` §6 and still requires an immediate notify + double-ledger line.

## 8. Isolation of rooms

Private mail bodies, family names attached to hard blocks, phone numbers, and government IDs are **out of git**. The dashboard's hard block is labeled as a standing personal call at Tue/Thu 6–7 PM ET without naming who is on it.

## 9. Discernment-update (from GbotAR0 Discerner Protocol)

Every prompt and response is classified by `scripts/discern-update.js` before the worktree is updated:

```
raw prompt / response
  -> http://127.0.0.1:8795   (Discerner daemon, if up)
  -> http://127.0.0.1:11434  (local Ollama Qwen fallback)
  -> discerner/ archive
  -> write-forward append to INSTRUCTIONS.md / REFERENCE.md / PLAYBOOK.md / PLAY.html / master-task-list
```

The classifier does not write app files until `--apply`. Apply never deletes. See `DISCERNER.md`.

---

*End of modus operandi. Effective 2026-12-03. Siblings: `SOP.md`, `DISCERNER.md`, GbotAR0 `SOP-GitArchitecture.md`, GbotAR0 `SOP-AppCreationModusOperandi.md`.*
