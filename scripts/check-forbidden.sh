#!/usr/bin/env bash
# Fails if source or build output contains patterns the spec forbids.
# AC9 (grep part), N1 (no third-party hosts), N10 (no HTML injection), N11 (no inline handlers, no eval).
# ESLint catches most of these in TS/TSX; this also covers HTML, CSS, public/ and the built dist/.
set -euo pipefail
cd "$(dirname "$0")/.."

fail=0
report() {
  echo "::error::$1"
  echo "$2"
  fail=1
}

# 1. Unsafe DOM writes and code execution in source.
if hits=$(grep -rnE 'innerHTML|outerHTML|insertAdjacentHTML|dangerouslySetInnerHTML|\beval\(|new Function\(' src index.html); then
  report "Forbidden DOM/eval pattern in source (N10, N11)" "$hits"
fi

# 2. Inline event-handler attributes in HTML.
if hits=$(grep -rnE '<[^>]+[[:space:]]on[a-z]+[[:space:]]*=' index.html public $( [ -d dist ] && echo dist/index.html ) 2>/dev/null); then
  report "Inline event handler attribute in HTML (N11)" "$hits"
fi

# 3. External URLs. Allowed: XML namespaces (not fetched) and React's error-message links (text only).
allow='^https?://(www\.w3\.org/|react\.dev/errors/)'
paths=(src index.html public)
[ -d dist ] && paths+=(dist)
if hits=$(grep -rnoE 'https?://[^"'"'"' )`<>]+' "${paths[@]}" | awk -F: -v allow="$allow" '{url=$0; sub(/^[^:]+:[0-9]+:/, "", url); if (url !~ allow) print}'); [ -n "$hits" ]; then
  report "External URL in source or build (N1)" "$hits"
fi

if [ "$fail" -ne 0 ]; then
  exit 1
fi
echo "check-forbidden: OK"
