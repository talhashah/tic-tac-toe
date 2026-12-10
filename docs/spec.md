# Spec: Tic-Tac-Toe

Source: `docs/intent.md` (accepted 2026-12-10)
Status: ACCEPTED by Talha (2026-12-10). v4 amendments (see section 6) approved by Talha (2026-12-10).
Policies applied (copies in `policies/`): `brand-style` v2 (colour fixes from v4, published in Build task T5), `security-baseline` v1, `ux-standards` v1, `tech-stack` v1. Compliance: not applicable (no personal data, no regulated domain).

## 1. Requirements

### Functional
| ID | Requirement |
|----|-------------|
| F1 | 3x3 board. X moves first, players alternate. |
| F2 | A move on an occupied cell is silently ignored (waiver W2). |
| F3 | Detect a win (row, column, diagonal) and a draw. Highlight the winning line. |
| F4 | After the game ends, no more moves until "New game"; clicks on the board are silently ignored (waiver W2). |
| F5 | Start screen with two options: **Vs Computer** and **Two Players**. |
| F6 | Vs Computer asks for difficulty: **Easy**, **Medium**, **Difficult**. At the start of each game (including New game) the starter is chosen at random; the starter plays X. If the computer starts, it makes the first move without input. |
| F7 | Two Players: both play on the same device, alternating turns. Player 1 is X and starts every game. |
| F8 | Status line always shows the mode and either whose turn it is or the result. In Vs Computer it also shows the human's mark for the current game, and "Computer is thinking" during the computer's turn. |
| F9 | Session scoreboard labelled **Player 1 / Player 2 / Draws**, counting wins by player, not by mark. Each label shows the player's current mark. In Vs Computer, Player 1 is the human ("Player 1 (you)", "Player 2 (computer)"). Resets on page reload or mode change. |
| F10 | Controls: **New game** (same mode, keeps score) and **Change mode** (resets score). |
| F11 | **Change mode** asks for confirmation only if a game is in progress or the score is non-zero. |
| F12 | Theme toggle: Light (default) and Dark, labeled, showing its current state. |
| F13 | Computer's turn: an animated "thinking" indicator is shown and the computer moves after a short randomised delay (about 600–900ms). Board input is ignored while it thinks. |

### Computer difficulty
| Level | Behavior |
|-------|----------|
| Easy | Random empty cell. |
| Medium | Take a winning move if available, else block the human's win, else random. |
| Difficult | Minimax, preferring faster wins and slower losses; ties broken by lowest cell index. Never loses, whether it plays X (first) or O. |

### Non-functional (policy-derived rules marked)
| ID | Requirement | Source |
|----|-------------|--------|
| N1 | No backend, no network calls, no tracking, no third-party hosts. | security |
| N2 | Fully keyboard-operable; cells are `<button>`; visible focus; logical tab order. | ux |
| N3 | WCAG AA contrast in both themes (4.5:1 text, 3:1 UI), computed and recorded, not assumed. | ux, brand |
| N4 | X and O distinguishable by shape, not color. | ux, brand |
| N5 | Status changes announced via `aria-live="polite"`. Icon-only controls have accessible names. | ux |
| N6 | Touch targets at least 44x44px. Usable at 360px width without horizontal scroll. | ux |
| N7 | Honor `prefers-reduced-motion`. Feedback animation (placing a mark, win line) under 300ms. The looping thinking indicator is exempt from the 300ms limit and is static under reduced motion. | ux |
| N8 | Colors only via the brand tokens (CSS custom properties). | brand |
| N9 | System font stack; no web fonts. | brand, security |
| N10 | Runtime dependencies limited to `react` and `react-dom`, pinned by lockfile, audited in CI. Untrusted text never set via `innerHTML` or `dangerouslySetInnerHTML`. | security, tech-stack |
| N11 | No inline event handlers and no `eval`. (CSP itself is waived, see section 4.) | security |
| N12 | Only storage key: `ttt-theme` (`"light"`/`"dark"`), non-personal, written only after the user toggles. Falls back to Light if unavailable. | security |
| N13 | Game logic and AI are framework-free TypeScript modules (no React or DOM imports), unit-tested with Vitest. | tech-stack |
| N14 | TypeScript strict mode. CI gates: typecheck, lint, test, build. | tech-stack |
| N15 | No backend or REST API. FastAPI is not used in this project. | tech-stack, intent |

## 2. Design

### Stack and hosting (per `tech-stack` v1)
React and TypeScript (strict), built with Vite, npm, tested with Vitest (plus React Testing Library for the UI flow) and Playwright (dev dependency only, Chromium) for browser checks that jsdom cannot do, linted with ESLint and Prettier. Plain CSS with custom properties for theming. No backend: the intent rules out networking, so FastAPI is not used here (deviation from nothing; the skill says not to add a backend to a client-only feature). Hosting on GitHub Pages, deployed from a GitHub Actions build of `dist/`. CI uses a least-privilege `permissions:` block and pinned actions.

### Layout (as built, v4.1)
```
index.html  vite.config.ts  playwright.config.ts  tsconfig.json  eslint.config.js  package.json  package-lock.json  .nvmrc
src/
  logic/  game.ts  ai.ts  session.ts  status.ts      # framework-free (N13)
  components/  App.tsx  StartScreen.tsx  GameScreen.tsx  Board.tsx  Mark.tsx
               StatusLine.tsx  Scoreboard.tsx  ConfirmDialog.tsx  ThemeToggle.tsx
  hooks/  useTheme.ts  useGame.ts
  theme.ts  styles.css  main.tsx
public/  theme-init.js  favicon.svg
scripts/  check-contrast.ts  check-forbidden.sh  check-policy-sync.sh
tests/  game  ai  session  status  useGame  app  confirm  theme (*.test.ts[x]), helpers.ts, setup.ts
e2e/  smoke.spec.ts  helpers.ts                    # Playwright (Chromium)
docs/  intent.md  spec.md  plan.md  contrast.md  release-review.md
policies/  .claude/skills/   (identical copies)
CLAUDE.md   .github/workflows/ ci.yml  deploy.yml   .github/dependabot.yml
```

### Data model (TypeScript)
```ts
type Player = 'X' | 'O';
type Cell = Player | null;
type Level = 'easy' | 'medium' | 'difficult';
interface GameState { board: Cell[]; current: Player; status: 'playing'|'won'|'draw'; winner: Player|null; line: number[]|null }
applyMove(state: GameState, index: number): GameState   // immutable; invalid move returns same state
chooseMove(board: Cell[], player: Player, level: Level, rng?: () => number): number   // works for either mark; throws on a full board
// Session state (useGame) also holds: mode, level, humanMark (Vs Computer), score {player1, player2, draws}, computerThinking
```
`rng` is injectable so tests are deterministic. React components only render state and dispatch moves; they contain no game rules.

### Visual design (from brand-style)
Theme is applied with a `data-theme` attribute on the root element. Centered card on a tinted background; one indigo accent; 12px card radius; 8px spacing grid. Tokens (`--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--border`, plus `--on-accent`, `--cell-border`, `--focus` added in v4) hold the Light and Dark values defined in `policies/brand-style` v2. X is two crossing SVG strokes, O is an SVG ring, same stroke weight. Screens: Start (mode, then difficulty if Vs Computer) and Game (status, board, scoreboard, controls). Theme toggle in the header on both screens.

## 3. Acceptance criteria
- AC1: All 8 winning lines detected for X and O.
- AC2: Full board with no line is a draw.
- AC3: Playing into a taken cell changes nothing.
- AC4: Medium takes an immediate win, otherwise blocks an immediate human win.
- AC5: Difficult never loses: exhaustive test over all human move sequences, with the computer playing X (moving first) and playing O.
- AC6: Easy only picks empty cells and is not always optimal over many seeded runs.
- AC7: First load is Light; toggling switches to Dark and the choice persists on reload.
- AC8: Both modes, all difficulties, and theme toggle completable by keyboard alone.
- AC9: No console errors; no network requests beyond own static files; no `innerHTML` or `dangerouslySetInnerHTML` in source (checked by grep in CI).
- AC10: No horizontal scroll at 360px; controls at least 44x44px.
- AC11: Every text/background token pair in both themes meets WCAG AA, verified by a script.
- AC12: Status updates are announced in an `aria-live` region.
- AC13: Over seeded runs, both the human and the computer start at least once; the starter always plays X; when the computer starts, it makes the first move without input; the scoreboard credits wins to the right player when marks swap.
- AC14: While the computer is thinking, a "thinking" indicator is visible and announced, board input is ignored, and the indicator is not animated under `prefers-reduced-motion`.

## 4. Flagged concerns and waivers

### Waivers (decided by product owner)
- **W1: Content-Security-Policy waived.** `security-baseline` v1 asks for a CSP. Waived for this learning project: GitHub Pages cannot send CSP headers and a meta tag is only partial protection. The other security rules still apply. Revisit if the project ever handles user data or moves to hosting that can set headers.
- **W2: Silent ignore on blocked moves (added v4).** `ux-standards` v1 says blocked actions give clear feedback, not silence. Clicks on taken cells, on the board after the game ends, and while the computer is thinking are ignored with no extra feedback, because the mark in the cell, the result in the status line, and the thinking indicator already show why. Cells keep accessible names that include their mark. Decided by Talha, 2026-12-10.

### Concerns
1. **Policy skills are my first drafts.** I wrote them, not you, and I set the palette. Treat them as proposals; edit any rule you disagree with.
2. **Brand colors fail in three places (computed in v4).** Light `--muted` on `--bg` is 4.45:1; `--border` is 1.15–1.52:1 as a UI boundary in both themes; white on Dark `--accent` is 2.98:1. **Decision (Talha, 2026-12-10):** fix in `brand-style` v2 (darker Light `--muted`, new `--on-accent`, `--cell-border`, `--focus`), verified by the AC11 script.
3. **Medium is beatable with a fork.** It only takes wins and blocks immediate threats. Intended, between Easy and Difficult.
4. **Confirm-on-change-mode (F11)** is my reading of the UX rule about resets. It adds a dialog to build; drop it if you want fewer moving parts. **Decision (Talha, 2026-12-10): keep.**
5. **Stack is heavier than the problem needs.** React, TypeScript and a build step are more than tic-tac-toe requires. Chosen deliberately to practice your real stack inside the SDLC, per `tech-stack` v1. **Decision (Talha, 2026-12-10): acknowledged, proceed.**
6. **Build step changes CI and deploy.** Deploy now means building `dist/` and publishing through Actions. Plan will cover this.
7. **Branch protection** is available for public repos on the free plan. **Decision (Talha, 2026-12-10):** protect `main` (PR + CI required, 0 approvals) and gate deploys on the `github-pages` environment with Talha as required reviewer.

## 5. Open questions from intent, resolved
1. Stack and hosting: React + TypeScript + Vite on GitHub Pages, no backend.
2. Difficulty behavior: table above.
3. Theme default: Light; OS setting not followed, to match "default theme". Easy to change.

## 6. Change log
- **v4 (2026-12-10, from Plan review):** random starter in Vs Computer with starter playing X (F6, F7); status shows mark and thinking state (F8); Player 1 / Player 2 scoreboard counted by player (F9); thinking indicator (F13, AC14, N7 clarified); Difficult tested in both seatings (AC5); random-start AC13; waiver W2 for silent ignore (F2, F4); Playwright added as dev dependency; `Level` value `'hard'` renamed `'difficult'`; brand tokens moved to `brand-style` v2 with contrast fixes. Details and reasons: `docs/plan.md` sections 4 to 6.
- **v4.1 (2026-12-10, release review, documentation only):** section 2 Layout updated to the as-built file structure. No requirement changes.
