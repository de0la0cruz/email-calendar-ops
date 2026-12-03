#!/usr/bin/env bash
# Secret / PII scan for this public repository.
# Exit 0 = clean. Exit 1 = hits. Never prints secret values — only path:line and rule id.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

hits_file="$(mktemp)"
trap 'rm -f "$hits_file"' EXIT
: > "$hits_file"

report() {
  local rule="$1" file="$2" line="$3"
  printf 'HIT %s  %s:%s\n' "$rule" "$file" "$line"
  echo x >> "$hits_file"
}

scan_file() {
  local file="$1"
  case "$file" in
    ./scripts/secret-scan.sh) return 0 ;;
  esac

  local base
  base="$(basename "$file")"
  if [[ "$base" == ".env" || "$base" == .env.* ]]; then
    report ENV_FILE "$file" 0
  fi

  # Skip empty or clearly binary files
  if ! grep -Iq . "$file" 2>/dev/null; then
    return 0
  fi

  local ln rest
  while IFS= read -r match; do
    ln="${match%%:*}"
    report PRIVATE_KEY "$file" "$ln"
  done < <(grep -nE 'BEGIN (RSA |OPENSSH |EC |DSA )?PRIVATE KEY' "$file" || true)

  while IFS= read -r match; do
    ln="${match%%:*}"
    report TOKEN "$file" "$ln"
  done < <(grep -nE 'ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|sk_live_[A-Za-z0-9]{16,}' "$file" || true)

  while IFS= read -r match; do
    ln="${match%%:*}"
    report NAMED_TOKEN "$file" "$ln"
  done < <(grep -nE '(^|[^A-Za-z0-9_])(AG_NG_GITHUB_TOKEN|AWS_SECRET_ACCESS_KEY|GITHUB_TOKEN)[=:]' "$file" || true)

  while IFS= read -r match; do
    ln="${match%%:*}"
    rest="${match#*:}"
    if echo "$rest" | grep -qE '555[-. ][0-9]{3}[-. ][0-9]{4}'; then
      continue
    fi
    report PHONE "$file" "$ln"
  done < <(grep -nE '\(?[2-9][0-9]{2}\)?[-. ][0-9]{3}[-. ][0-9]{4}' "$file" || true)

  while IFS= read -r match; do
    ln="${match%%:*}"
    report PERSONAL_EMAIL "$file" "$ln"
  done < <(grep -nEi '[A-Z0-9._%+-]+@(gmail|icloud|me|mac|outlook|hotmail|yahoo|aol|proton|protonmail)\.[A-Z]{2,}' "$file" || true)
}

while IFS= read -r -d '' file; do
  scan_file "$file"
done < <(find . -type f \
  ! -path './.git/*' \
  ! -path './node_modules/*' \
  ! -name 'SHA256SUMS' \
  -print0)

hit_count="$(wc -l < "$hits_file" | tr -d ' ')"
if [[ "$hit_count" -gt 0 ]]; then
  printf 'SECRET-SCAN FAILED: %s hit(s). Nothing should be committed until these are removed.\n' "$hit_count" >&2
  exit 1
fi

echo "SECRET-SCAN OK: no tokens, keys, .env files, phone numbers, or personal emails in the tree."
exit 0
