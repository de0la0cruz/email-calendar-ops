# GIT-TREE — Email & Calendar Operations

Standalone public Git tree. Histories are **not** merged with GbotAR0, AGNG2, or Chaucer. Chaucer supplies *structure*; GbotAR0 supplies *modus operandi* and the master-task-list schema. This repo is the source of truth for Email & Calendar Operations.

## Layout

```
.
├── README.md
├── INSTRUCTIONS.md
├── REFERENCE.md
├── PLAYBOOK.md
├── PLAY.html
├── TASKS.json
├── execution-log.md
├── GIT-TREE.md
├── SOP.md
├── MODUS-OPERANDI.md
├── SOP-OllamaDefault.md
├── DISCERNER.md
├── CONTRIBUTING.md
├── LICENSE
├── SHA256SUMS
├── package.json
├── .gitignore
├── run.exe                          # POSIX bash play launcher (chmod +x)
├── app/
│   ├── app.js
│   ├── data.js
│   ├── engine.js
│   ├── serve.js
│   └── styles.css
├── discerner/
│   ├── README.md
│   ├── events/                      # append-only input events
│   ├── classifications/             # (a)/(b)/(c) records
│   └── holds/                       # hold-skip / proposals
├── master-task-list/
│   ├── run.exe                      # nested sub-app launcher (required)
│   ├── MASTER-TASK-LIST.md
│   ├── master-task-list.json
│   ├── append-task.js
│   ├── modus-operandi.md
│   ├── sops.md
│   ├── reapportionment.md
│   └── tasks/
│       ├── 001-gmail-triage-last-4-days.md
│       ├── 002-icloud-mail-triage-last-4-days.md
│       ├── 003-usps-huntington-bank-mail-tracking.md
│       ├── 004-apple-calendar-sync-no-overlaps.md
│       ├── 005-apple-reminders-t-minus-5.md
│       ├── 006-zoom-link-chaser-t-minus-60.md
│       ├── 007-portal-and-linkedin-responses.md
│       ├── 008-public-repo-and-sop-maintenance.md
│       └── 009-run-exe-and-discernment-update-hook.md
└── scripts/
    ├── secret-scan.sh
    ├── run-lib.sh
    ├── plays.json
    ├── ollama-qwen-client.js
    ├── ollama-qwen-config.json
    ├── discern-update.js
    └── discern-update.md
```

## Write rules

1. One git writer at a time. Linear-intent history. **Never force-push.** Never rewrite history.
2. Secret-pattern scan (`./scripts/secret-scan.sh`) of the tree must come back clean before every commit. A hit halts the commit.
3. `master-task-list.json` is the machine source of truth. Markdown under `master-task-list/` is regenerated (`node master-task-list/append-task.js --regen`). Do not hand-edit generated files and then skip `--check`.
4. `execution-log.md` is append-only (double-ledger with the master task list).
5. Live credentials, `.env`, and `config.local.json` are git-ignored and must never be added.
6. Rhizomic links (read-only pointers, not history merges): public GbotAR0 hub; Chaucer as a local structure model, not a git remote of this tree.
7. **`run.exe` is required** at the root of every new app and nested sub-app (POSIX `#!/usr/bin/env bash`, `chmod +x`, `--list` / `--help` / direct plays via Ollama).
8. Chat-driven updates go through `scripts/discern-update.js` first (Discerner `127.0.0.1:8795` or Ollama `127.0.0.1:11434`). Write-forward only.

## Block tags

When a path cannot be written, append a line to `execution-log.md`:

```
[BLOCK:<code>] <short non-secret reason> <ISO-8601 ET>
```

Known codes: `SECRETS`, `OVERLAP`, `HARDBLOCK`, `MISSING-LINK`, `APPROVAL`, `PORTAL`, `USPS-IMAGE`, `OLLAMA`.
