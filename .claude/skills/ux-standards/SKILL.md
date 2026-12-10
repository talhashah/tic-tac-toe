---
name: ux-standards
description: UX and accessibility standards for web UIs: keyboard use, WCAG AA, responsive layout, feedback and state design. Use when writing or reviewing a spec, mockup or front-end code.
---

# UX standards (v1)

Turn each relevant rule into a testable acceptance criterion.

## Accessibility (WCAG 2.2 AA)
- Everything operable by keyboard, visible focus indicator, logical tab order.
- Real button/a/input elements, not clickable divs.
- Contrast 4.5:1 text, 3:1 large text and UI boundaries, in every theme.
- Never color alone for meaning; add shape, text or icon.
- Dynamic status announced via aria-live=polite.
- Accessible names for icon-only controls. Touch targets at least 44x44px.
- Respect prefers-reduced-motion; feedback animation under 300ms.

## Layout
- Mobile-first; usable at 360px with no horizontal scroll. Relative units.

## Interaction
- Always show state: whose turn, what mode, what just happened.
- Reset or destructive actions reachable but hard to trigger by accident; confirm only when meaningful progress would be lost.
- Blocked actions give clear feedback, not silence.
- Theme toggle is labeled and shows its current state.
- Sensible defaults so the first action takes one click.

## Review checklist
- Whole flow keyboard-only? Every state has text feedback? Both themes checked for contrast? Tested at 360px and desktop?
