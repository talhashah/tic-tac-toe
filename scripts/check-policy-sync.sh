#!/usr/bin/env bash
# policies/ is the source of truth; .claude/skills/ must be an identical copy (plan Q6).
set -euo pipefail
cd "$(dirname "$0")/.."

fail=0
for dir in policies/*/ .claude/skills/*/; do
  name=$(basename "$dir")
  a="policies/$name/SKILL.md"
  b=".claude/skills/$name/SKILL.md"
  if [ ! -f "$a" ] || [ ! -f "$b" ]; then
    echo "::error::Skill '$name' exists in only one of policies/ and .claude/skills/"
    fail=1
  elif ! diff -u "$a" "$b"; then
    echo "::error::$b differs from $a"
    fail=1
  fi
done

if [ "$fail" -ne 0 ]; then
  exit 1
fi
echo "check-policy-sync: OK"
