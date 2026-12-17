#!/usr/bin/env bash
# Run by a person, not the agent: push the branch and open the PR.
set -euo pipefail
title="$(git log -1 --pretty=%s)"
git push -u origin HEAD
gh pr create --base main --title "$title" --body-file .pr/body.md
