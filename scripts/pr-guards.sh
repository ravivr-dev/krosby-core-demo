#!/usr/bin/env bash
# Guards from the rule file, enforced in CI as well as locally.
set -euo pipefail
BASE="${1:-origin/main}"
git rev-parse --verify -q "$BASE" >/dev/null || BASE=main
fail=0

# Rule 4: PR under 260 changed lines (lockfiles excluded).
lines=$(git diff --numstat "$BASE"...HEAD -- . ':(exclude)package-lock.json' | awk '{a+=$1+$2} END {print a+0}')
if [ "$lines" -gt 260 ]; then
  echo "✗ PR changes $lines lines; the cap is 260. Split it."; fail=1
else
  echo "✓ PR size: $lines changed lines (cap 260)"
fi

# Rule 3: existing acceptance tests are never edited, renamed or deleted.
edited=$(git diff --name-status "$BASE"...HEAD -- tests/acceptance | grep -E '^(M|D|R)' || true)
if [ -n "$edited" ]; then
  echo "✗ Existing acceptance tests were changed:"; echo "$edited"; fail=1
else
  echo "✓ No existing acceptance test edited"
fi

# Rule 6: PR body lists what was touched outside scope (CI passes PR_BODY).
if [ -n "${PR_BODY:-}" ]; then
  if echo "$PR_BODY" | grep -q "Touched outside the ticket's scope"; then
    echo "✓ PR lists what it touched outside scope"
  else
    echo "✗ PR body is missing 'Touched outside the ticket's scope'"; fail=1
  fi
fi
exit $fail
