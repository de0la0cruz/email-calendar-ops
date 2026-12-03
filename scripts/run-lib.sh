# Shared play launcher for email-calendar-ops and nested sub-apps.
# Sourced by run.exe. Requires: REPO_ROOT, APP_SLUG.
# shellcheck shell=bash
set -euo pipefail

PLAYS_JSON="${PLAYS_JSON:-$REPO_ROOT/scripts/plays.json}"
CLIENT="${CLIENT:-$REPO_ROOT/scripts/ollama-qwen-client.js}"
DISCERN="${DISCERN:-$REPO_ROOT/scripts/discern-update.js}"
OLLAMA_BASE="${OLLAMA_QN_BASE:-${OLLAMA_BASE_URL:-http://127.0.0.1:11434}}"
NODE_BIN="${NODE_BIN:-}"

find_node() {
  if [[ -n "$NODE_BIN" && -x "$NODE_BIN" ]]; then
    return 0
  fi
  NODE_BIN="$(command -v node || true)"
  if [[ -z "$NODE_BIN" ]]; then
    NODE_BIN="$(ls /opt/homebrew/bin/node "$HOME/.local/bin/node" /usr/local/bin/node 2>/dev/null | head -1 || true)"
  fi
  if [[ -z "$NODE_BIN" ]]; then
    echo "node not found (needs Node 16+)" >&2
    return 1
  fi
}

usage() {
  cat <<EOF
${APP_SLUG} play launcher (run.exe)

Usage:
  ./run.exe --help
  ./run.exe --list
  ./run.exe <play> [args]
  ./run.exe --play <play> [args]

Local Ollama: ${OLLAMA_BASE}
Default model: host Qwen per SOP-OllamaDefault.md (override with --model NAME).

Every new app and nested sub-app must ship its own executable run.exe
(POSIX #!/usr/bin/env bash, chmod +x) that lists and runs that app's plays.

EOF
  list_plays
}

list_plays() {
  find_node
  "$NODE_BIN" -e '
    const fs = require("fs");
    const playsPath = process.argv[1];
    const slug = process.argv[2];
    const db = JSON.parse(fs.readFileSync(playsPath, "utf8"));
    const app = db.apps[slug];
    if (!app) {
      console.error("unknown app slug: " + slug);
      process.exit(1);
    }
    console.log(app.title + " plays:");
    const rows = app.plays.map((p) => {
      const aliases = (p.aliases && p.aliases.length) ? "  (aliases: " + p.aliases.join(", ") + ")" : "";
      return "  " + p.id.padEnd(14) + p.title + aliases;
    });
    console.log(rows.join("\n"));
    if (slug === "email-calendar-ops") {
      console.log("\nNested sub-app: master-task-list/run.exe --list");
    }
  ' "$PLAYS_JSON" "$APP_SLUG"
}

resolve_play() {
  local name="$1"
  find_node
  "$NODE_BIN" -e '
    const fs = require("fs");
    const db = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    const slug = process.argv[2];
    const name = process.argv[3];
    const app = db.apps[slug];
    if (!app) process.exit(2);
    const play = app.plays.find((p) => p.id === name || (p.aliases || []).includes(name));
    if (!play) process.exit(3);
    process.stdout.write(JSON.stringify(play));
  ' "$PLAYS_JSON" "$APP_SLUG" "$name"
}

ollama_chat() {
  local prompt="$1"
  local model="${PLAY_MODEL:-}"
  find_node
  if [[ -n "$model" ]]; then
    "$NODE_BIN" "$CLIENT" --chat "$prompt" --model "$model" --max-tokens "${PLAY_MAX_TOKENS:-400}"
  else
    "$NODE_BIN" "$CLIENT" --chat "$prompt" --max-tokens "${PLAY_MAX_TOKENS:-400}"
  fi
}

run_local() {
  local local_kind="$1"
  shift || true
  find_node
  case "$local_kind" in
    none) return 0 ;;
    probe)
      "$NODE_BIN" "$CLIENT" --probe
      ;;
    ping)
      "$NODE_BIN" "$CLIENT" --ping
      ;;
    serve)
      exec "$NODE_BIN" "$REPO_ROOT/app/serve.js"
      ;;
    check)
      "$NODE_BIN" "$REPO_ROOT/master-task-list/append-task.js" --check
      ;;
    scan)
      bash "$REPO_ROOT/scripts/secret-scan.sh"
      ;;
    hygiene)
      "$NODE_BIN" "$REPO_ROOT/master-task-list/append-task.js" --check
      bash "$REPO_ROOT/scripts/secret-scan.sh"
      ;;
    regen)
      "$NODE_BIN" "$REPO_ROOT/master-task-list/append-task.js" --regen
      ;;
    discern)
      "$NODE_BIN" "$DISCERN" "$@"
      ;;
    list-tasks)
      "$NODE_BIN" -e '
        const db = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
        for (const t of db.tasks) console.log(String(t.id).padStart(3, "0") + "  " + t.status.padEnd(18) + t.title);
      ' "$REPO_ROOT/master-task-list/master-task-list.json"
      ;;
    add)
      "$NODE_BIN" "$REPO_ROOT/master-task-list/append-task.js" --add "$@"
      ;;
    update)
      "$NODE_BIN" "$REPO_ROOT/master-task-list/append-task.js" --update "$@"
      ;;
    *)
      echo "unknown local play action: $local_kind" >&2
      return 1
      ;;
  esac
}

play_brief() {
  local id="$1" title="$2" card="$3"
  cat <<EOF
You are the Email & Calendar Operations play runner for Edgar de la Cruz.
Timezone: America/Detroit. Write-forward only. No secrets, phones, private emails, or employer identities.
Play: ${id} — ${title}
Standing card: ${card}
SOP overrides: no overlapping meetings; Apple Reminder at T-5 minutes; Zoom-link auto-cancel at T-60 for video; phone interviews where the employer calls you are exempt.
Return a short operator brief: DO NOW, DO NOT, REFER. Never invent GREEN or LIVE. If a live adapter is missing, say so and keep working the synthetic board.
EOF
}

run_play() {
  local name="$1"
  shift || true
  local json local_kind title card id
  if ! json="$(resolve_play "$name")"; then
    echo "unknown play: $name" >&2
    echo "Try: ./run.exe --list" >&2
    return 1
  fi
  id="$(printf '%s' "$json" | "$NODE_BIN" -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>{const p=JSON.parse(s);process.stdout.write(p.id);})')"
  title="$(printf '%s' "$json" | "$NODE_BIN" -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>{const p=JSON.parse(s);process.stdout.write(p.title);})')"
  card="$(printf '%s' "$json" | "$NODE_BIN" -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>{const p=JSON.parse(s);process.stdout.write(p.card||"");})')"
  local_kind="$(printf '%s' "$json" | "$NODE_BIN" -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>{const p=JSON.parse(s);process.stdout.write(p.local||"none");})')"

  echo "[play] $APP_SLUG / $id — $title"
  echo "[ollama] $OLLAMA_BASE"

  case "$local_kind" in
    probe|ping)
      run_local "$local_kind"
      return $?
      ;;
    add|update|discern)
      # Pass remaining flags to the local command; still brief via Ollama when reachable.
      if ollama_chat "$(play_brief "$id" "$title" "$card")" >/tmp/email-ops-play-brief.json 2>/tmp/email-ops-play-brief.err; then
        echo "[ollama brief]"
        "$NODE_BIN" -e 'const fs=require("fs"); const j=JSON.parse(fs.readFileSync("/tmp/email-ops-play-brief.json","utf8")); console.log(j.reply || j.note || JSON.stringify(j));'
      else
        echo "[BLOCK:OLLAMA] local daemon not reachable; continuing with the local play command."
        cat /tmp/email-ops-play-brief.err >&2 || true
      fi
      run_local "$local_kind" "$@"
      return $?
      ;;
  esac

  if ollama_chat "$(play_brief "$id" "$title" "$card")" >/tmp/email-ops-play-brief.json 2>/tmp/email-ops-play-brief.err; then
    echo "[ollama brief]"
    "$NODE_BIN" -e 'const fs=require("fs"); const j=JSON.parse(fs.readFileSync("/tmp/email-ops-play-brief.json","utf8")); console.log(j.reply || j.note || JSON.stringify(j));'
  else
    echo "[BLOCK:OLLAMA] local daemon not reachable at $OLLAMA_BASE. Play card still follows."
    echo "$card"
    cat /tmp/email-ops-play-brief.err >&2 || true
    if [[ "$local_kind" == "none" ]]; then
      return 1
    fi
  fi

  run_local "$local_kind" "$@"
}

run_main() {
  local play=""
  local args=()
  if [[ $# -eq 0 ]]; then
    usage
    return 0
  fi
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --help|-h) usage; return 0 ;;
      --list|-l) list_plays; return 0 ;;
      --play)
        shift
        play="${1:-}"
        shift || true
        args+=("$@")
        break
        ;;
      --model)
        PLAY_MODEL="${2:-}"
        shift 2 || true
        ;;
      --)
        shift
        args+=("$@")
        break
        ;;
      --*)
        if [[ -z "$play" ]]; then
          echo "unknown flag: $1" >&2
          usage >&2
          return 2
        fi
        args+=("$1")
        shift
        ;;
      *)
        if [[ -z "$play" ]]; then
          play="$1"
          shift
        else
          args+=("$1")
          shift
        fi
        ;;
    esac
  done
  if [[ -z "$play" ]]; then
    usage
    return 0
  fi
  run_play "$play" "${args[@]+"${args[@]}"}"
}
