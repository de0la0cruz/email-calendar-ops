# `scripts/discern-update.js`

Zero-dependency Node 16+ hook. Companion of [`DISCERNER.md`](../DISCERNER.md) and `./run.exe discern`.

```bash
node scripts/discern-update.js --help
node scripts/discern-update.js --prompt "four-day Gmail sweep still unanswered" --response "queued three threads"
node scripts/discern-update.js --prompt "…" --apply
```

Exit 0 prints a JSON receipt with `eventFile`, `classFile`, `labels`, and `applied` (empty unless `--apply`).

Daemon: `http://127.0.0.1:8795/classify`. Fallback: `scripts/ollama-qwen-client.js` against `http://127.0.0.1:11434`.
