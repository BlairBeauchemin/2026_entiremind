#!/usr/bin/env bash
# Stop hook: before Claude ends a turn, run typecheck + unit tests — but only when
# code actually changed, and quietly. Exit 2 sends Claude back to fix a failure;
# exit 0 lets it stop.
#
# Kept deliberately lean on tokens:
#   - no code changed on this branch (vs origin/main or the working tree) → skip
#   - nothing changed since the last passing run (fingerprint cache)         → skip
#   - pass → print nothing; fail → print only the tail of the failing output
#   - after 3 consecutive failed attempts, let Claude stop and report instead
#     of looping forever on something it can't fix

set -u
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}" || exit 0

# Not a git checkout or no dependencies installed → nothing sensible to run.
git rev-parse --git-dir >/dev/null 2>&1 || exit 0
[ -d node_modules ] || exit 0

CODE_RE='\.(ts|tsx|js|jsx|mjs|cjs|json)$|^supabase/'

changed_files() {
  {
    base=$(git merge-base HEAD origin/main 2>/dev/null) && git diff --name-only "$base" HEAD
    git diff --name-only HEAD
    git ls-files --others --exclude-standard
  } 2>/dev/null | sort -u
}

CODE_CHANGED=$(changed_files | grep -E "$CODE_RE" || true)
[ -n "$CODE_CHANGED" ] || exit 0

# Fingerprint of the current code state; skip if it already passed.
STATE_DIR="$(git rev-parse --git-dir)/claude-stop-check"
mkdir -p "$STATE_DIR"
FP=$( { git rev-parse HEAD; git diff HEAD; git ls-files --others --exclude-standard -z | xargs -0 -r cat 2>/dev/null; } | sha1sum | cut -d' ' -f1 )
[ "$(cat "$STATE_DIR/passed" 2>/dev/null)" = "$FP" ] && exit 0

OUT=$(mktemp)
trap 'rm -f "$OUT"' EXIT

fail() {
  n=$(( $(cat "$STATE_DIR/fails" 2>/dev/null || echo 0) + 1 ))
  echo "$n" > "$STATE_DIR/fails"
  if [ "$n" -gt 3 ]; then
    rm -f "$STATE_DIR/fails"
    echo "$1 still failing after 3 attempts — stopping. Tell the user what is broken instead of retrying." >&2
    exit 0
  fi
  echo "$1 failed — fix it before finishing (attempt $n of 3). Last lines:" >&2
  tail -n 40 "$OUT" >&2
  exit 2
}

npm run --silent typecheck >"$OUT" 2>&1 || fail "Typecheck (npm run typecheck)"
npx vitest run --reporter=dot --silent >"$OUT" 2>&1 || fail "Unit tests (npm run test:run)"

echo "$FP" > "$STATE_DIR/passed"
rm -f "$STATE_DIR/fails"
exit 0
