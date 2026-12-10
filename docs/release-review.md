# Release review: v1.0.0

Date: 2026-12-10
Live: https://talhashah.github.io/tic-tac-toe/
Scope: spec v4, plan T0 to T13. This is the hand-off from Build/Deploy to Maintain.

## 1. Outcome against the intent

| Intent goal | Status |
|-------------|--------|
| Professional-looking game | Shipped. Reviewed in screenshots at 360px and 1280px, both themes. |
| Light (default) and Dark themes, user-switchable | Shipped (F12, AC7). |
| Vs Computer with Easy, Medium, Difficult | Shipped (F6, AC4 to AC6). Difficult never loses. |
| Two Players on one device | Shipped (F7). |
| Deployed, tested, every playbook phase exercised | Done (section 5). |

## 2. Acceptance criteria

All 14 pass. CI runs every check on each PR and again on `main` before deploy. The browser checks also run against the live site after each deploy.

| AC | What | Evidence |
|----|------|----------|
| AC1 | All 8 lines for X and O | `tests/game.test.ts` (16 cases) |
| AC2 | Full board, no line → draw | `tests/game.test.ts` |
| AC3 | Taken cell changes nothing | `tests/game.test.ts`, `tests/app.test.tsx` |
| AC4 | Medium wins, else blocks | `tests/ai.test.ts` |
| AC5 | Difficult never loses, as X and as O | `tests/ai.test.ts`: every possible human game, 569 as O, 73 as X, 0 losses |
| AC6 | Easy picks only empty cells, not always optimal | `tests/ai.test.ts` (1,000 seeded runs) |
| AC7 | Light first; Dark persists on reload | `tests/theme.test.tsx`, `e2e/smoke.spec.ts` (real reload, no flash) |
| AC8 | Everything by keyboard alone | `tests/app.test.tsx` (all levels × both starters), `e2e/smoke.spec.ts` |
| AC9 | No console errors, no outside requests, no `innerHTML` | `scripts/check-forbidden.sh`, ESLint rules, `e2e/smoke.spec.ts` |
| AC10 | No horizontal scroll at 360px; 44px targets | `e2e/smoke.spec.ts` (both themes, every screen) |
| AC11 | WCAG AA for every token pair | `scripts/check-contrast.ts` → `docs/contrast.md` (24 pairs) |
| AC12 | Status announced via `aria-live` | `tests/app.test.tsx` |
| AC13 | Random starter; starter plays X; computer opens unprompted | `tests/session.test.ts`, `tests/useGame.test.tsx`, `tests/app.test.tsx`, `e2e/smoke.spec.ts` |
| AC14 | Thinking indicator; input ignored; static under reduced motion | `tests/useGame.test.tsx`, `tests/app.test.tsx`, `e2e/smoke.spec.ts` |

Test totals: 131 unit/component tests (Vitest) and 9 browser tests (Playwright, Chromium). Throughout the build, I planted bugs in each module to confirm the tests fail on them (recorded in each PR).

## 3. Policy review checklists

### tech-stack v1
- **Spec stack matches, or each deviation is justified?** Yes. Deviations are recorded in `CLAUDE.md`:
  - TypeScript 6.0, not 7.0, because typescript-eslint doesn't support 7 yet;
  - `eslint-plugin-react` dropped, because it doesn't support ESLint 10;
  - Playwright added as a dev dependency (spec v4, A8).
- **All four CI gates defined?** Yes: typecheck, lint (plus format check), test and build, in `ci.yml` `verify`.
- **Any dependency or backend added without need?** No. Runtime deps are `react` and `react-dom` only, and there's no backend. Every dev dependency is a test, lint or build tool.

### security-baseline v1
- **New network call, storage key, dependency or action justified in the spec?** Yes:
  - no network calls in source (grep: no `fetch`, XHR, WebSocket, beacon or dynamic import);
  - one storage key, `ttt-theme` (N12), written only on toggle;
  - actions are the official checkout, setup-node, upload-artifact, upload-pages-artifact and deploy-pages, all pinned by full SHA.
- **User-controlled strings reaching the DOM unsafely?** None. There is no user text input. ESLint and `check-forbidden.sh` block `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML`, `eval`, `new Function` and inline `on*=` attributes.
- **Secret-like strings in the repo?** None. A grep of tracked files found only policy and doc text. No secrets are used: Pages deploys with OIDC.
- **CI and deploy:**
  - top-level `contents: read`; only the deploy job has `pages: write` and `id-token: write`;
  - deploys only from `main` after a PR with CI passing, plus approval on the `github-pages` environment;
  - `main` is protected: PR required, `verify` and `e2e` required, no force-push or deletion, admins included;
  - Dependabot alerts on: 0 open.
- **CSP:** waived (W1). See follow-ups.

### ux-standards v1
- **Whole flow keyboard-only?** Yes. Tested in jsdom and in Chromium, including the dialog's focus trap and focus return.
- **Every state has text feedback?** Yes: the status line covers turn, mark, thinking, result and draw. The exception is silent ignore of blocked moves, which is waiver W2 (decided by Talha).
- **Both themes checked for contrast?** Yes, computed (AC11), not assumed.
- **Tested at 360px and desktop?** Yes: measured at 360×740 and 1280×800 and reviewed in screenshots (T10), with a committed 360px test (T11).
- **Other rules:** real buttons, visible focus ring, `aria-live="polite"`, accessible names on all cells, marks differ by shape, win shown by a drawn line plus text, motion under 300ms and off under reduced motion, confirmation only when progress would be lost.

### brand-style v2
- **Colours only from tokens?** Yes. Grep: no colour literals in `src/` outside the token blocks in `styles.css`. One exception: `public/favicon.svg` can't read CSS variables, so it hard-codes the Light accent (noted in `CLAUDE.md`).
- **Both themes reviewed?** Yes.
- **Gaps reported, not invented?** Yes. Three v1 contrast failures were found by computation and fixed in brand-style v2, with the change log in the skill.
- **Other rules:** system font stack, no web fonts; type scale 14/16/20/28/40; radii 12/8; 8px spacing grid; one accent; centred card; SVG marks with the same stroke weight.

## 4. Deviations from the plan

- **No coverage report:** the plan's CI sketch ran `npm test -- --coverage`, but this was never wired up and needs `@vitest/coverage-v8`. Tests are instead mapped to every AC and checked with planted bugs. See follow-ups.
- **`ci.yml` triggers:** it no longer runs on push to `main`; `deploy.yml` calls it on the merged commit instead, as the plan intended.
- **`Cell.tsx` folded into `Board.tsx`:** session and status rules got their own framework-free modules (`src/logic/session.ts`, `src/logic/status.ts`). Spec section 2's layout is updated to match the as-built code (spec v4.1, documentation only).
- **Test-setup shims in `tests/setup.ts`:**
  - a `jest` shim, because React Testing Library only advances Jest fake timers;
  - a stand-in for `<dialog>` `showModal`/`close`/Escape, because jsdom lacks them.
  Both are explained inline, and the browser tests cover the real behaviour.

## 5. Playbook phases exercised

| Phase | Artifacts |
|-------|-----------|
| Plan | `docs/intent.md` (accepted) |
| Design | `docs/spec.md` v4 (accepted), policy skills in `policies/` and `.claude/skills/`, waivers W1 and W2 |
| Build | `docs/plan.md`, `CLAUDE.md`, PRs #4, #5 and #7 to #15, one task per PR |
| Test | Vitest and React Testing Library, Playwright, contrast and forbidden-pattern checks, required CI checks, planted-bug checks |
| Deploy | `deploy.yml`: CI again, then build, human approval, deploy, live browser tests. Live since 2026-12-10. |
| Maintain | Dependabot (npm and Actions), this review, the follow-ups below, tag `v1.0.0` |

## 6. Known limitations

- **Browsers:** tested in Chromium only. Firefox and Safari (WebKit) are untested. Native `<dialog>`, `color-mix()` and CSS `aspect-ratio` are supported in current versions of both, but this hasn't been verified.
- **Computer move during the dialog:** if the computer is thinking when the Change mode dialog opens, its move still lands behind the dialog. This is harmless: Cancel shows the up-to-date board.
- **Board navigation:** the board uses Tab between the 9 cells. Arrow-key navigation is not implemented; it isn't required by the spec.

## 7. Follow-ups (Maintain backlog)

1. **TypeScript 7:** upgrade when typescript-eslint supports it, and remove the `typescript` ignore rule in `.github/dependabot.yml`.
2. **CSP (waiver W1):** revisit if the app ever handles user data, adds third-party content, or moves to hosting that can set headers.
3. **`eslint-plugin-react`:** re-add when it supports ESLint 10, if its rules are wanted.
4. **Cross-browser:** consider adding Firefox and WebKit projects to `playwright.config.ts`. It's cheap, and it covers Safari users.
5. **Coverage:** optionally add `@vitest/coverage-v8` and report coverage in CI. Pick a threshold before gating on it.
6. **Dialog:** optionally pause the computer's move while the Change mode dialog is open.
7. **Developer setup:** nvm isn't loaded by the default shell on the dev machine. Add the nvm lines to `~/.zshrc`, or keep using `source ~/.nvm/nvm.sh && nvm use`.
