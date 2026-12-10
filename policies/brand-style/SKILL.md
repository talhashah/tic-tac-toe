---
name: brand-style
description: Visual identity rules (colors, type, spacing, themes) for Talha's projects. Use when designing or reviewing any UI, spec or mockup so look and feel stay consistent.
---

# Brand style (v2)

Apply when writing a spec, mockup or UI code. Flag any departure.

## Principles
- Professional, calm, uncluttered. One accent color. No decorative gradients.
- Generous whitespace; content in a centered card.

## Tokens (CSS custom properties; both themes share one stylesheet)
| Token | Light (default) | Dark | Use |
|-------|-----------------|------|-----|
| --bg | #F6F7FB | #0B1020 | Page background |
| --surface | #FFFFFF | #151B2E | Card background |
| --text | #1E293B | #E5E7EB | Body text, game marks |
| --muted | #5F6E84 | #9CA3AF | Secondary text |
| --accent | #4F46E5 | #818CF8 | The one accent: primary buttons, accent text, win line |
| --on-accent | #FFFFFF | #0B1020 | Text on accent backgrounds |
| --border | #E2E8F0 | #2A3350 | Decorative dividers only, never a control boundary |
| --cell-border | #7D8BA1 | #626E90 | Board cells and control boundaries (3:1) |
| --focus | #4F46E5 | #818CF8 | Focus ring |

Computed against WCAG AA for every text/background and UI-boundary pair the UI uses. Before shipping any change, recompute (4.5:1 body, 3:1 large text and UI components) and adjust if needed. Never claim a pass without computing.

### Changes from v1 (2026-12-10)
- `--muted` Light #64748B → #5F6E84: v1 was 4.45:1 on `--bg`, below 4.5:1.
- Added `--on-accent`: white on Dark `--accent` was 2.98:1.
- Added `--cell-border`: `--border` is 1.15–1.52:1, too faint for UI boundaries (WCAG 1.4.11). `--border` is now decorative only.
- Added `--focus` so the focus ring has its own token.

## Type and shape
- System font stack. No web fonts. Scale 14/16/20/28/40px; body 16px minimum.
- Radius 12px cards, 8px buttons. 8px spacing grid.
- Light is the default theme; Dark is opt-in via a visible toggle.

## Game marks
- X: two crossing strokes. O: a ring. SVG, same stroke weight, distinguishable by shape.

## Review checklist
- Colors come only from the tokens. Both themes reviewed. Gaps are reported, not invented.
