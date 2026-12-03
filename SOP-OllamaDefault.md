# SOP — Ollama Default (reference copy)

Every call to this app's language model — including `./run.exe` plays and `scripts/discern-update.js` — goes through a **local Ollama daemon** by default.

- Endpoint: `http://127.0.0.1:11434` (pin `127.0.0.1`, not `localhost`, so IPv6 `::1` never hits a different daemon).
- Health check: `curl -s http://127.0.0.1:11434/api/tags`
- Generation ping: `./run.exe ping` or `curl -s http://127.0.0.1:11434/api/generate -d '{"model":"<installed-model>","prompt":"ping","stream":false}'`
- Cloud models are a fallback only, used when the local daemon is down and the owner allows it.

## Per-host default Qwen model

| Host | Default model |
|---|---|
| Mac Studio | `qwen3-coder:30b` |
| Mac Mini | `qwen2.5:7b-instruct` |
| MacBook Air | `qwen2.5-coder:7b` |
| Box (Linux) | `qwen2.5:1.5b-instruct` |

`scripts/ollama-qwen-client.js` picks the first installed name from that host's preference list. Override with `GBOTAR0_OLLAMA_MODEL`, `OLLAMA_MODEL`, or `./run.exe --model NAME <play>`.
