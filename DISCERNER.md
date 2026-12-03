# Discernment-update hook

Modeled on GbotAR0's **Active Discernment-and-Filing Layer** (`SOP-AppCreationModusOperandi` §5, Discerner Protocol). Every chat prompt and response that touches this app is **classified**, then **filed write-forward**. Passive dump-into-git without discernment is not compliance.

## Pipeline

```
raw prompt / response
  -> Discerner daemon at http://127.0.0.1:8795   (if GbotAR0 Discerner is up)
  -> else local Ollama at http://127.0.0.1:11434 (host Qwen per SOP-OllamaDefault.md)
  -> discerner/events/ + discerner/classifications/  (append-only JSON)
  -> optional --apply of dated appends
  -> secret-scan + path-scoped commit (never force-push)
```

The five-minute auto-commit hook (GbotAR0 GAR-78, when that host is running it) must **never** be the first writer of an unclassified event.

## Classify

```bash
./run.exe discern --prompt "standing request: add a play for X"
node scripts/discern-update.js --prompt "…" [--response "…"]
node scripts/discern-update.js --event path.json --apply
```

`--apply` is opt-in. The model step is classify-only unless `--apply` is present. Apply is append-only: new task rows, dated SOP/MO entries, execution-log lines, hold records. It never deletes, never rewrites `PLAY.html` in place, never force-pushes.

## Classes

| Class | Meaning | Filing |
|---|---|---|
| `(a)` | New master-task-list item | `append-task.js --add` |
| `(b)` | SOP / modus operandi update | Dated write-forward entry on `SOP.md` / `MODUS-OPERANDI.md` |
| `(c)` `app-state` | Dashboard / worktree state | `execution-log.md` |
| `(c)` `reference-artifact` | Reference material | append `REFERENCE.md` |
| `(c)` `sub-app-change` | Nested app (must still ship `run.exe`) | `execution-log.md` |
| `(c)` `hold-skip` | Not enough information | `discerner/holds/` |

Low-confidence work is `(c) hold-skip`. Never invent GREEN or LIVE.

## Surfaces the agent may update (write-forward)

`INSTRUCTIONS.md`, `REFERENCE.md`, `PLAYBOOK.md`, `PLAY.html`, `master-task-list/`, plus the worktree around them. Newest dated instruction wins. Playable names are never silently dropped.

## Local model

Pin `127.0.0.1`, not hostname `localhost`. Host Qwen defaults: Studio `qwen3-coder:30b`; Mini `qwen2.5:7b-instruct`; Air `qwen2.5-coder:7b`; box `qwen2.5:1.5b-instruct`. Cloud models are an exception that requires Edgar's word for that run.
