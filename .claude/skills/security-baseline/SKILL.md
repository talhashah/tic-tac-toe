---
name: security-baseline
description: Security rules for small web projects: no secrets in repos, no unnecessary data collection, safe DOM and dependency practices. Use when writing or reviewing specs, code, CI and deploys.
---

# Security baseline (v1)

State which rules apply to a change and flag conflicts with other policies rather than resolving them silently.

## Data and privacy
- Collect nothing the feature does not need. No analytics, trackers or third-party requests unless the spec justifies them.
- Client storage only for non-personal preferences; document each key in the spec.

## Secrets
- Never commit tokens, keys, passwords or .env files. .gitignore entry from the first commit.
- CI secrets only from the platform secret store; never echo them.

## Web code
- Never insert untrusted text with innerHTML; use textContent or DOM APIs.
- Prefer zero runtime dependencies. Any dependency is named in the spec with a reason, pinned, and checked for advisories.
- No third-party scripts, fonts or images. Self-host or omit.
- Work under a strict Content-Security-Policy (no inline handlers, no eval). GitHub Pages cannot set headers, so use a meta CSP where feasible and say so.

## CI and deploy
- GitHub Actions: least-privilege `permissions:`; pin third-party actions to a version tag or SHA.
- Production deploys only via merge to main through a reviewed PR or a human approval step.
- Enable branch protection on main when the plan allows.

## Review checklist
- New network call, storage key, dependency or action: justified in the spec?
- Any user-controlled string reaching the DOM unsafely?
- Any secret-like string in the diff?
