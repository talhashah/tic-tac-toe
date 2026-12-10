# Plan: Tic-Tac-Toe

Source: `docs/spec.md` (accepted 2026-12-10), `docs/intent.md`, policy skills v1 (`policies/`, mirrored in `.claude/skills/` on branch `chore/project-skills`).
Status: ACCEPTED by Talha (2026-12-10). COMPLETE: v1.0.0 released 2026-12-10, see `docs/release-review.md`.
Decisions (Talha, 2026-12-10): all questions in section 5 resolved. Playwright added for browser tests; the computer shows an animated "thinking" indicator; Vs Computer picks the starter at random each game and the starter plays X; scoreboard labels are Player 1 / Player 2 / Draws. These are applied in spec v4, see section 6.

## 0. How to read this plan

- Tasks are in build order. Each lists the spec items it implements and the acceptance criteria (AC) it must satisfy. A task is done when its ACs are checked by an automated test (or by a named manual check, if no automated check is possible) and CI is green.
- One task is one PR into `main`, unless noted. Every PR runs the CI gates from T2 onward.
- All questions are resolved (section 5). Section 6 lists the spec changes they required, now applied in spec v4.

## 1. Tasks

### T0. Repo prerequisites (no app code)
- Merge `chore/project-skills` so Claude Code loads the policy skills in Build. `policies/` is the source of truth; `.claude/skills/` is a copy, checked for drift in CI (T2).
- Extend `.gitignore` with `dist/`, `coverage/`, `playwright-report/`, `test-results/`, `*.local`.
- GitHub settings:
  - Settings → Pages → Source: **GitHub Actions**.
  - Branch protection (or a ruleset) on `main`: require a PR, require the CI status check, block force-push and deletion. The repo is public, so this is available on the free plan (resolves spec concern 7). A solo owner cannot approve their own PR, so set required approvals to 0 and rely on the environment approval below for the human gate.
  - Environment `github-pages`: deployment branch limited to `main`, required reviewer Talha. Each deploy waits for your approval in the Actions tab.
  - Enable Dependabot alerts and Dependabot version updates for `npm` and `github-actions`.
- Satisfies: security-baseline "CI and deploy" rules, spec concern 7.

### T1. Scaffold the project
- Create a Vite `react-ts` app with the spec layout. Use npm and commit `package-lock.json`. Use the current stable majors of React, Vite, TypeScript, Vitest, ESLint and Prettier, and record their versions in `CLAUDE.md`.
- `tsconfig`: `strict: true`, plus `noUncheckedIndexedAccess` (board indexing is the main risk) and `noFallthroughCasesInSwitch`.
- `vite.config.ts`: `base: '/tic-tac-toe/'` for the GitHub Pages project URL. Vitest config: `jsdom` environment for `*.test.tsx` and `node` for logic tests.
- ESLint (flat config): typescript-eslint strict, react-hooks, `no-eval`, `no-implied-eval`, `react/no-danger`. Add a `no-restricted-imports` rule for `src/logic/**` that forbids `react`, `react-dom` and DOM globals (enforces N13). Prettier, plus `eslint-config-prettier`.
- npm scripts: `typecheck`, `lint`, `format:check`, `test`, `build`, `check:contrast`, `check:forbidden`, `check:policy-sync`, `test:e2e`, `preview`.
- `.nvmrc` / `engines.node`: current Node LTS.
- `CLAUDE.md`: commands, layout, the "logic is framework-free" rule, the policies to load, and the recorded dependency versions.
- `package.json` `dependencies`: only `react` and `react-dom`. Everything else goes in `devDependencies`.
- Satisfies: N10 (runtime deps), N13 (enforced by lint), N14 (strict), N9 (no font imports in the template; remove the Vite demo CSS and assets).
- Done 2026-12-10, notes:
  - TypeScript is 6.0, not 7.0: typescript-eslint supports TypeScript < 6.1 only.
  - `eslint-plugin-react` is dropped because it doesn't support ESLint 10; `no-restricted-syntax` rules cover `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML` and `new Function`.
  - Vitest's per-file environment glob option no longer exists, so UI tests opt into jsdom with a `// @vitest-environment jsdom` comment.
  - The `check:*` and `test:e2e` scripts are added in the tasks that create them (T2, T5, T11), so no script points at a missing file.
  - Scaffold written by hand rather than with `npm create vite`, to avoid demo assets.

### T2. CI workflow (before any feature code, so every later PR is gated)
- `.github/workflows/ci.yml` (details in section 2).
- `scripts/check-policy-sync.sh`: fails if any file under `.claude/skills/` differs from its counterpart in `policies/` (Q6).
- `scripts/check-forbidden.sh`: fails if `src/` or `index.html` contains `innerHTML`, `dangerouslySetInnerHTML`, `eval(`, `new Function`, or inline `on*=` HTML attributes. It also fails if `src/`, `index.html` or `dist/` contains any `http(s)://` URL that is not on an allowlist (for example the SVG xmlns).
- Satisfies: N14 (four gates), N10 (audit), AC9 (the grep part), N11 (static part).
- Done 2026-12-10: also adds `check-policy-sync.sh` and `.github/dependabot.yml`. The URL check allows `www.w3.org` XML namespaces and `react.dev/errors/` links in React's error text; neither is fetched.

### T3. Game rules: `src/logic/game.ts`
- Write the `GameState`, `applyMove`, `createGame`, `WIN_LINES` (8 lines), and `emptyCells` helper, with no React or DOM imports.
- `applyMove` returns the **same object reference** for an invalid move (occupied cell, out-of-range index, game over), so the UI can skip re-rendering; the click is silently ignored (decision 2026-12-10).
- Tests (`tests/game.test.ts`): each of the 8 lines for X and for O. A full board with no line is a draw. A board that wins on the 9th move is a win, not a draw. Occupied, out-of-range and post-game moves return the identical state. Players alternate and X starts.
- Satisfies: F1, F2, F3 (logic), F4 (logic), AC1, AC2, AC3.
- Done 2026-12-10: also walks every reachable game (255,168, of which 46,080 draws) and checks invariants at each state. After the game ends, `current` stays as the player who made the last move.

### T4. Computer player: `src/logic/ai.ts`
- `chooseMove(board, player, level, rng = Math.random)`. Its precondition is at least one empty cell, and it throws otherwise.
- Easy: a uniform random empty cell, using `rng`.
- Medium: a winning move, else a block, else random. If several cells qualify, choose among them using `rng`.
- Difficult: minimax with depth scoring (prefer the fastest win and the slowest loss). Ties are broken deterministically by lowest index, so tests are reproducible. Memoization is optional because the search space is small.
- Tests (`tests/ai.test.ts`):
  - AC4: table-driven boards where Medium must win, must block, and must prefer winning over blocking.
  - AC5: enumerate **every** human move sequence against Difficult, recursively over all legal human replies, in **both** seatings: human X vs computer O, and computer X (moving first) vs human O. Assert that the computer never loses in any terminal state. Also assert the count of games explored, so an accidentally pruned enumeration cannot pass silently.
  - AC6: over 1,000 seeded runs, Easy only ever returns empty indices. On a board where a winning move exists, Easy picks a non-winning cell at least once. Use a seeded PRNG (for example mulberry32 in the test helpers) so the test is deterministic, not flaky.
- Medium and Easy are tested with the computer playing both X and O.
- Satisfies: F6 (AI behavior), AC4, AC5, AC6.
- Done 2026-12-10: Difficult never loses in all 569 games as O and all 73 games as X (counts pinned in inline snapshots). `chooseMove` also throws on a board that is already won. The seeded PRNG and a `board('X.O ...')` picture helper live in `tests/helpers.ts` for reuse in T7 and T8.

### T5. Design tokens, base styles, and contrast gate
- `src/styles.css`: the six brand tokens for `:root[data-theme="light"]` and `[data-theme="dark"]`. Add the extra tokens the brand table lacks (see issues S1 to S3): `--on-accent`, `--focus`, `--cell-border` (or a stronger `--border`), and `--danger` if the confirm dialog needs it. Use the system font stack, the 14/16/20/28/40 type scale, 12px card and 8px button radii, an 8px spacing grid, and relative units.
- `scripts/check-contrast.ts`: parses the token values **from `styles.css`** (single source of truth). It checks every foreground/background pair that is actually used: text 4.5:1, large text and UI boundaries 3:1. It writes a table to `docs/contrast.md` and exits non-zero on any failure. It runs in CI.
- Fix the failing pairs found in section 4 (S1 to S3). Record the before and after values in the PR, and update `policies/brand-style` to v2 (and its `.claude/skills/` copy) in the same PR. Fixes: darken Light `--muted`, add `--on-accent`, `--cell-border` and `--focus`.
- Satisfies: N3, N8, N9, AC11.
- Done 2026-12-10: Light `--muted` #5F6E84, `--cell-border` #7D8BA1 / #626E90, `--on-accent` #FFFFFF / #0B1020, `--focus` = accent. `--danger` was not needed. 22 pairs pass; on the v1 values the script fails exactly S1 to S3. CI also fails if the committed `docs/contrast.md` is out of date. The script runs on Node's built-in TypeScript support, with no extra dependency.

### T6. Theme: `useTheme` + `ThemeToggle`
- Light is the default. The hook reads `localStorage['ttt-theme']` inside try/catch, writes it **only** on toggle, and falls back to Light on any error or unexpected value. It sets `document.documentElement.dataset.theme`.
- Avoid a flash of the wrong theme for Dark users: load a tiny `public/theme-init.js` (an external file, not an inline script) synchronously in `<head>` to set `data-theme` before first paint.
- Toggle: a real `<button>` with `aria-pressed` and a visible text label that shows the current state (for example "Theme: Dark"). It sits in the header on both screens.
- Tests (`tests/app.test.tsx`): the first render is Light and storage is not written. After toggling, `data-theme` is dark and storage holds `"dark"`. Unmounting and remounting (simulating a reload) keeps Dark. When storage throws, the app renders Light without crashing.
- Satisfies: F12, N12, AC7.
- Done 2026-12-10: the toggle is a `<button role="switch" aria-checked>` named "Dark theme" with a visible track and On/Off text. That is the standard switch pattern, and it is clearer than `aria-pressed` with a changing label. `theme-init.js` is tested by importing it in jsdom. A real browser reload is checked in T11.

### T7. Session state: `useGame` hook
- State: `screen` (`start` | `difficulty` | `game`), `mode`, `level`, `game: GameState`, `humanMark` (Vs Computer only), `score {player1, player2, draws}`, `computerThinking`.
- **Random starter (Vs Computer):** at the start of every game, including New game, a coin flip with an injectable `rng` decides who starts. The starter plays X, so F1 ("X moves first") still holds and the human's mark can change between games. If the computer starts, it makes the first move after the thinking delay. Two Players is unchanged: Player 1 is X and starts every game.
- **Thinking delay:** the computer moves after a randomised delay of about 600–900ms (constants in one place), long enough for the thinking indicator to register. The delay stays under reduced motion, but the animation does not (see T8). The board is locked while the computer is thinking: clicks are silently ignored, and the board has `aria-busy="true"`. The thinking indicator is the feedback. Clear the pending timeout on New game, Change mode and unmount, so a stale computer move can never land on a new board.
- Score is tracked **by player, not by mark**: in Vs Computer, Player 1 is the human and Player 2 is the computer, whichever mark they hold this game. In Two Players, Player 1 is X and Player 2 is O. Score is incremented exactly once per finished game. New game keeps the score. Change mode resets it.
- "Game in progress" (for F11) means `status === 'playing'` and at least one move has been made.
- Tests use fake timers and a seeded `rng`, and cover: both starter outcomes (the human gets X when starting, and the computer gets X and moves first otherwise), score credited to the right player when marks swap, New game vs Change mode, no stale computer move after New game mid-think, board locked during thinking, and the computer never moving in Two Players.
- Satisfies: F5, F6, F7, F9, F10, F11 (the logic part).
- Done 2026-12-10: the session rules are a pure reducer in `src/logic/session.ts`, tested in Node, and `useGame` only adds the timer and randomness. `thinking` is derived (game in play and it's the computer's mark to move), not stored. Stale computer moves are blocked twice: by effect cleanup and by a `gameId` check in the reducer. The thinking delay is 600–900ms and is kept under reduced motion; only the animation stops (T8).

### T8. UI components
- `StartScreen`: two mode buttons, then a difficulty step with Easy, Medium and Difficult and a Back option. Focus moves to the step heading when the step changes.
- `Board` / `Cell`: 9 `<button>`s with accessible names such as "Row 1, column 2, empty" or "…, X". Clicks or key presses on occupied cells, and on any cell after the game ends, are **silently ignored** (decision 2026-12-10): the visible X or O, and the result in the status line, already show why. Cells stay ordinary focusable buttons, and their accessible names include the mark so screen-reader users get the same information. X and O are SVG with the same stroke weight. The winning line is marked by a drawn strike line **and** the status text, not by color alone.
- Status line: an `aria-live="polite"` region showing mode plus turn or result. For example: "Vs Computer (Medium): you're X, your turn", "Computer goes first. You're O.", "Computer is thinking…", "You win!", "Computer wins", "Player 1 wins!", "Draw".
- **Thinking indicator:** while the computer is thinking, the status shows "Computer is thinking" with three animated dots (CSS-only, `aria-hidden`). Optionally, the empty cells get a subtle shimmer. The live region announces the text once, not each animation frame. Under `prefers-reduced-motion`, the text is static with no dots animation. It is a looping progress indicator, not feedback, so N7's 300ms limit applies to the mark and win-line animations, not to this (see spec amendment A5).
- `Scoreboard`: **Player 1 / Player 2 / Draws** in both modes. Each label also shows that player's current mark, for example "Player 1 (O)", because in Vs Computer the mark can change between games. In Vs Computer, Player 1 is the human. In Vs Computer, the labels also carry a hint: "Player 1 (you)" and "Player 2 (computer)".
- Controls: New game and Change mode.
- Motion: mark placement and win-line animation under 300ms, disabled under `prefers-reduced-motion`.
- Tests (RTL + user-event, keyboard only, with no `click` calls): complete a Two Players game to a win, complete one Vs Computer game per difficulty with each starter, and toggle the theme. Assert the thinking text appears and clears, and that the scoreboard credits the right player. Assert the live region text after each move and at the result. Assert that occupied cells don't change on Enter or Space.
- Satisfies: F1 to F8, F10 (UI), N2, N4, N5, N7, AC8, AC12.
- Done 2026-12-10: status, score and cell text are pure functions in `src/logic/status.ts`, tested in Node. Only the message is in the live region; the mode sits beside it, so it isn't re-announced each move. Focus moves to each new screen's heading, but not on first load. Change mode goes straight back to the start screen until T9 adds the dialog. Test setup includes a `jest` shim, because React Testing Library only advances Jest's fake timers and otherwise hangs under Vitest's.

### T9. Change-mode confirmation (F11)
- Use the native `<dialog>` with `showModal()`, which gives a focus trap and Escape to cancel. Title: "Change mode? This ends the current game and resets the score." Buttons: Cancel (initial focus) and Change mode. Focus returns to the trigger on cancel.
- The dialog is shown only if a game is in progress or the score is non-zero. Otherwise Change mode acts immediately.
- jsdom does not fully implement `<dialog>`, so either polyfill `showModal` in test setup or cover this in the T11 browser tests.
- Tests: no dialog on a fresh game with a zero score. Dialog shown mid-game. Dialog shown with a non-zero score after the game ends. Cancel keeps everything. Confirm resets the score and goes to the start screen.
- Satisfies: F11.
- Done 2026-12-10: the dialog is rendered only while open, with its open state held in React. Escape is routed through `onCancel` so state and the DOM stay in step. `tests/setup.ts` stands in for `showModal`/`close`/Escape in jsdom. The real focus trap and inert background are checked in T11. The computer's pending move still lands while the dialog is open; this is harmless, and Cancel returns you to the up-to-date board.

### T10. Responsive layout and touch targets
- Mobile-first CSS. The card width is `min(100%, …)`. Board cells use `aspect-ratio: 1` with a minimum of 44px. All controls have `min-block-size` and `min-inline-size` of 44px.
- Satisfies: N6, AC10 (verified in T11).
- Done 2026-12-10: measured in Chromium (Playwright run from a scratch folder, not committed) at 360×740 and 1280×800, in both themes, on start, difficulty, thinking, mid-game, dialog and won screens. There is no horizontal scroll anywhere and every button is at least 44×44, so the base layout already passed. Screenshots showed visual problems, which are fixed here:
  - the header wrapped, so the title is 20px on narrow screens and 28px from 30rem;
  - scoreboard numbers didn't line up;
  - the controls stacked unevenly, so they are now two equal columns;
  - the board jumped when the status wrapped to two lines, so the status now reserves that height.
  Card padding is also tighter on narrow screens. T11 turns these checks into committed tests.

### T11. Browser tests with Playwright
jsdom cannot measure layout, see real network traffic, or check console errors in a real build. Add Playwright (`@playwright/test`) as a **dev** dependency, Chromium only, running against `vite preview` of the production build (via Playwright's `webServer` config). Record its version in `CLAUDE.md`. Tests live in `e2e/`, separate from Vitest's `tests/`, and Vitest is configured to ignore `e2e/`:
- AC9: listen for `console` errors and `pageerror` (expect none). Log every request and assert each one is same-origin under `/tic-tac-toe/`.
- AC10: at a 360×740 viewport, `document.documentElement.scrollWidth <= 360` on both screens and in both themes. Every `button` has a bounding box of at least 44×44.
- AC8 (real browser): a keyboard-only run of Two Players to a result and a theme toggle, using `Tab`, `Enter` and `Space` only.
- F11: dialog behavior (focus trap, Escape, focus return).
- Thinking indicator: visible while the computer thinks; with `reducedMotion: 'reduce'` emulated, no running CSS animations.
- Optional: `@axe-core/playwright` (dev only) on both screens in both themes for extra a11y coverage.
- Upload the Playwright HTML report as a CI artifact when the job fails.
- Done 2026-12-10: 9 tests in `e2e/smoke.spec.ts`, stable over 10 repeats, plus a CI `e2e` job after `verify`. **Found a real bug the jsdom tests couldn't:** after Cancel or Escape, focus didn't return to Change mode. The app moved focus while the modal dialog was still open, and an open modal makes the page behind it inert. Fixed by closing the dialog before calling the handler. The test that computer-first games are playable by keyboard starts the computer by pressing New game until the coin flip picks it, because `Math.random` is also called before the coin flip. Planted bugs (old dialog code, an external image, animations under reduced motion) each fail a test.

### T12. Deploy workflow and first release
- `.github/workflows/deploy.yml` (see section 2). The first deploy happens from `main` after the T11 PR merges.
- README: add the live URL, how to run locally, and links to the docs.
- Post-deploy check: the `smoke` job in `deploy.yml` runs the T11 browser tests against the live URL (`E2E_BASE_URL`) after every deploy.
- Done 2026-12-10: `ci.yml` no longer runs on push to `main`, because `deploy.yml` calls it on the merged commit. First deploy approved and live 2026-12-10.

### T13. Release review (Maintain hand-off)
- Run each policy's review checklist against the final code and record the results in the PR.
- Make sure the spec, `docs/contrast.md` and `CLAUDE.md` all reflect what shipped.
- Tag `v1.0.0`.
- Record the follow-up items: brand-style v2 tokens, plus the CSP revisit trigger from waiver W1.
- Done 2026-12-10: `docs/release-review.md` records AC evidence, the policy checklists, deviations, known limitations and follow-ups. Spec layout updated to as-built (v4.1). The first deploy (run 48639241135) passed every job, including 9/9 browser tests against the live site.

## 2. CI and deploy setup

### `ci.yml`: gates for every PR and every push to `main`
```yaml
on:
  pull_request:
  push: { branches: [main] }
  workflow_call:
permissions:
  contents: read
concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - actions/checkout@<SHA>            # pinned by full SHA, tag in a comment
      - actions/setup-node@<SHA> (node-version-file: .nvmrc, cache: npm)
      - npm ci
      - npm run typecheck                 # gate 1
      - npm run lint && npm run format:check   # gate 2
      - npm test -- --coverage            # gate 3 (unit + RTL)
      - npm run build                     # gate 4
      - npm run check:contrast            # AC11
      - npm run check:forbidden           # AC9 grep, N11, no external URLs in dist/
      - npm run check:policy-sync         # .claude/skills matches policies/
      - npm audit --omit=dev --audit-level=low   # runtime deps: any advisory fails
      - npm audit --audit-level=high      # dev deps: high or critical fails
  e2e:                                    # Playwright
    needs: verify
    steps: npm ci, npx playwright install --with-deps chromium, npm run build, npm run test:e2e
```
- Required status checks on `main`: `verify` (and `e2e`).
- Pin every action by full commit SHA. Dependabot (`github-actions` ecosystem) keeps them current.
- No secrets are needed. Pages deploy uses OIDC (`id-token`), not tokens.

### `deploy.yml`: GitHub Pages
```yaml
on:
  push: { branches: [main] }
  workflow_dispatch:
permissions:
  contents: read
concurrency: { group: pages, cancel-in-progress: false }
jobs:
  ci:
    uses: ./.github/workflows/ci.yml      # re-run all gates on the merged commit
  build:
    needs: ci
    permissions: { contents: read }
    steps: checkout, setup-node, npm ci, npm run build,
           actions/upload-pages-artifact@<SHA> (path: dist)
  deploy:
    needs: build
    permissions: { pages: write, id-token: write }   # only this job gets write
    environment:
      name: github-pages                  # required reviewer = human approval step
      url: ${{ steps.deployment.outputs.page_url }}
    steps: actions/deploy-pages@<SHA> (id: deployment)
```
- To avoid running CI twice on `main`, remove the `push` trigger from `ci.yml` once `deploy.yml` exists. CI then runs on PRs, and deploy runs it again on `main`.
- Rollback: re-run `deploy.yml` with `workflow_dispatch` on a previous good commit, or revert the PR.
- Security-baseline compliance: least-privilege permissions per job, pinned actions, deploys only from `main` after a reviewed PR plus the environment approval, and no secrets.

## 3. Traceability

| AC | Task(s) | Check |
|----|---------|-------|
| AC1 | T3 | Vitest `game.test.ts` |
| AC2 | T3 | Vitest `game.test.ts` |
| AC3 | T3, T8 | Vitest (logic) + RTL (UI ignores) |
| AC4 | T4 | Vitest `ai.test.ts` |
| AC5 | T4 | Vitest exhaustive enumeration, both seatings |
| AC6 | T4 | Vitest seeded runs |
| AC7 | T6 | RTL with localStorage, remount |
| AC8 | T8, T11 | RTL user-event keyboard + Playwright |
| AC9 | T2, T11 | `check:forbidden` in CI + Playwright console/network |
| AC10 | T10, T11 | Playwright at 360px |
| AC11 | T5 | `check:contrast` in CI → `docs/contrast.md` |
| AC12 | T8 | RTL live-region assertions |
| AC13 (new) | T7, T8 | Vitest/RTL with seeded starter |
| AC14 (new) | T7, T8, T11 | RTL fake timers + Playwright reduced-motion |

Functional requirements: F1 to F4 → T3 and T8. F5 to F7 → T7 and T8. F8 → T8. F9 and F10 → T7 and T8. F11 → T7 and T9. F12 → T6.
Non-functional requirements: N1 → T2 and T11. N2 → T8. N3 → T5. N4 → T8. N5 → T8. N6 → T10. N7 → T8. N8 and N9 → T5. N10 → T1 and T2. N11 → T2. N12 → T6. N13 → T1, T3 and T4. N14 → T1 and T2. N15 → T1 (no backend scaffolded).

## 4. Spec issues: wrong or underspecified

### Wrong (contrast computed 2026-12-10, WCAG 2.x relative luminance)
- **S1. Light `--muted` fails body-text contrast on `--bg`:** #64748B on #F6F7FB = **4.45:1** (needs 4.5). It passes on `--surface` (4.76). Either keep muted text on the card only, and enforce that in the contrast script's pair list, or darken it (for example #5B6B80, to be verified by the script).
- **S2. `--border` fails 3:1 as a UI boundary in both themes:** Light 1.15 to 1.23, Dark 1.37 to 1.52. If board cells are defined only by a border, they fail WCAG 1.4.11. Either add a stronger `--cell-border` token or make cells distinguishable another way (a filled `--bg` cell on a `--surface` card is also only about 1.05 to 1.2:1, so a stronger token is the real fix).
- **S3. Dark: white text on `--accent` fails:** #FFFFFF on #818CF8 = **2.98:1**. Primary buttons in Dark need dark text (`--bg` on accent = 6.35). The token set has no `--on-accent`, so add one (Light #FFFFFF = 6.29, Dark #0B1020).
- The spec says the policies cover all colors (N8), but the token set has **no focus-ring, on-accent, win-highlight or danger token**. Accent as the focus color passes (5.87 to 6.35 against the backgrounds). The others need defining.
- **Level naming mismatch:** the type uses `'hard'` but the UI and spec say "Difficult". Pick one (recommended `'difficult'`) so tests and labels match the spec's words.
- **Spec layout puts tests in `tests/`.** The tech-stack policy allows "beside or mirroring src". That's fine, but `tests/` does not mirror `src/`. Either mirror it (`tests/logic/…`) or co-locate the tests. Minor.
- **The skills are not where the request says.** `.claude/skills/` exists only on the unmerged branch `chore/project-skills`. Its contents are byte-identical to `policies/`.

### Conflicts between spec and policy
- **F2 vs ux-standards "Blocked actions give clear feedback, not silence".** F2 says an occupied-cell move is "ignored", and F4 does the same after the game ends. **Decision (Talha, 2026-12-10): ignore silently.** The mark in the cell is the feedback. Record this as waiver W2 in the spec (amendment A10).
- **Deploy approval.** The security policy says "merge to main through a reviewed PR or a human approval step". A solo owner cannot approve their own PR on GitHub. The spec doesn't say which applies. The plan uses the environment required reviewer.

### Underspecified
1. **Computer turn timing and input locking.** ~~Unspecified.~~ Resolved: animated thinking indicator, randomised delay, board locked (T7, T8).
2. **Who starts in Vs Computer.** ~~Human always first.~~ Resolved: random starter each game; the starter plays X (T7).
3. **F8 "turn, the mode, or the result".** Should the status show mode **and** turn together (the UX policy says always show turn and mode)? The plan shows both.
4. **Scoreboard labels.** ~~Unspecified.~~ Resolved: Player 1 / Player 2 / Draws, scored by player (T7, T8).
5. **Changing difficulty.** The only path is Change mode, which resets the score. Is that intended?
6. **F11 "game in progress".** Is a fresh board with zero moves in progress? The plan says no.
7. **Difficult tie-breaking and search preference.** It is not specified whether the AI picks randomly among equally good moves or deterministically, or whether it prefers faster wins. This affects test determinism and how "alive" the AI feels.
8. **`chooseMove` on a full board** has no defined behavior. The plan throws an error.
9. **AC6 "not always optimal"** has no pass/fail threshold. The plan defines one in T4.
10. **AC7 "persists on reload"** doesn't say whether toggling back to Light persists too. Under N12 it should, because a toggle writes the value.
11. **AC9 and AC10 are not checkable in Vitest/jsdom.** ~~No browser tool.~~ Resolved: Playwright (T11).
12. **N11 "no inline event handlers".** In React, `onClick` props are not inline HTML handlers. Clarify that the rule means no `on*=` attributes in HTML or `index.html`, as checked by `check:forbidden`.
13. **Theme flash on load** for returning Dark users isn't addressed. The plan uses an external init script.
14. **GitHub Pages base path** (`/tic-tac-toe/`) isn't mentioned. Without it the built assets 404.
15. **The `npm audit` threshold** isn't defined, and dev-dependency advisories could block CI for issues that never reach users. The plan uses strict thresholds for runtime deps and high or above for dev deps.
16. **Node version** and where it's recorded aren't specified. The plan uses `.nvmrc` plus `CLAUDE.md`.
17. **`.gitignore`** lacks `dist/` and test output folders.
18. **Win highlight without color** isn't stated explicitly, although N4 and the UX policy require it. The plan uses a strike line plus status text.

## 5. Questions for Talha (recommended answer first)

All resolved 2026-12-10:
- Q1 Playwright: yes. Q3 thinking indicator: animated (T8). Q4 labels: Player 1 / Player 2 / Draws. Q8 random starter, starter plays X.
- Q2 taken cells and finished board: **silently ignore clicks** (not the recommendation; the visible mark is the feedback).
- Q5 deploy gate: environment `github-pages` with you as required reviewer, plus branch protection requiring a PR with 0 approvals.
- Q6 `policies/` is the source of truth, with a CI drift check against `.claude/skills/`.
- Q7 fix contrast S1 to S3 with new tokens and a darker Light `--muted`, and publish `brand-style` v2.
- Q9 Vs Computer labels show "(you)" and "(computer)".

## 6. Spec amendments (applied in spec v4, 2026-12-10)

- **A1. F6:** replace "Human is X, computer is O" with "At the start of each game, the starter is chosen at random. The starter plays X." F1 ("X moves first") is unchanged.
- **A2. F8:** the status also shows the human's mark for this game and "Computer is thinking" during the computer's turn.
- **A3. F9:** the scoreboard is labelled Player 1 / Player 2 / Draws and counts wins by player, not by mark. In Vs Computer, Player 1 is the human.
- **A4. AC5:** Difficult never loses whether it plays X (moving first) or O.
- **A5. N7:** clarify that the 300ms limit applies to feedback animations (placing a mark, the win line). The looping thinking indicator is exempt, and it is static under reduced motion.
- **A6. New AC13:** over seeded runs, both the human and the computer start at least once; the starter always plays X; when the computer starts, it makes the first move without input.
- **A7. New AC14:** while the computer is thinking, a "thinking" indicator is visible and announced, the board ignores input, and the indicator is not animated under `prefers-reduced-motion`.
- **A8. Stack:** add Playwright (dev dependency only) for browser tests. N10 is unaffected because it covers runtime dependencies only.
- **A9. Data model:** `chooseMove` is already mark-agnostic; add `humanMark` to the session state and rename `Level` value `'hard'` to `'difficult'`.
- **A10. Waiver W2:** F2 and F4 ignore clicks on taken cells and after the game ends with no extra feedback, departing from ux-standards "Blocked actions give clear feedback, not silence". Reason: the mark in the cell and the result in the status line already explain why. Decided by Talha, 2026-12-10.
- **A11. Brand tokens:** the spec's colour section points to `brand-style` v2 (fixed `--muted`, new `--on-accent`, `--cell-border`, `--focus`).
