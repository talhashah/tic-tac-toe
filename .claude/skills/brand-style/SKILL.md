---
name: brand-style
description: Visual identity rules (colors, type, spacing, themes) for Talha's projects. Use when designing or reviewing any UI, spec or mockup so look and feel stay consistent.
---

# Brand style (v1)

Apply when writing a spec, mockup or UI code. Flag any departure.

## Principles
- Professional, calm, uncluttered. One accent color. No decorative gradients.
- Generous whitespace; content in a centered card.

## Tokens (CSS custom properties; both themes share one stylesheet)
| Token | Light (default) | Dark |
|-------|-----------------|------|
| --bg | #F6F7FB | #0B1020 |
| --surface | #FFFFFF | #151B2E |
| --text | #1E293B | #E5E7EB |
| --muted | #64748B | #9CA3AF |
| --accent | #4F46E5 | #818CF8 |
| --border | #E2E8F0 | #2A3350 |

Proposed values. Before shipping, compute every text/background pair against WCAG AA (4.5:1 body, 3:1 large text and UI components) and adjust if needed. Never claim a pass without computing.

## Type and shape
- System font stack. No web fonts. Scale 14/16/20/28/40px; body 16px minimum.
- Radius 12px cards, 8px buttons. 8px spacing grid.
- Light is the default theme; Dark is opt-in via a visible toggle.

## Game marks
- X: two crossing strokes. O: a ring. SVG, same stroke weight, distinguishable by shape.

## Review checklist
- Colors come only from the tokens. Both themes reviewed. Gaps are reported, not invented.
