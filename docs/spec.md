# Spec: Tic-Tac-Toe

Source: `docs/intent.md` (accepted 2026-12-10)
Status: ACCEPTED by Talha (2026-12-10)
Policies applied (copies in `policies/`): `brand-style` v1, `security-baseline` v1, `ux-standards` v1, `tech-stack` v1. Compliance: not applicable (no personal data, no regulated domain).

## 1. Requirements

### Functional
| ID | Requirement |
|----|-------------|
| F1 | 3x3 board. X moves first, players alternate. |
| F2 | A move on an occupied cell is ignored. |
| F3 | Detect a win (row, column, diagonal) and a draw. Highlight the winning line. |
| F4 | After the game ends, no more moves until "New game". |
| F5 | Start screen with two options: **Vs Computer** and **Two Players**. |
| F6 | Vs Computer asks for difficulty: **Easy**, **Medium**, **Difficult**. Human is X, computer is O. |
| F7 | Two Players: both play on the same device, alternating turns. |
| F8 | Status line always shows whose turn it is, the mode, or the result. |
| F9 | Session scoreboard (X wins, O wins, draws). Resets on page reload or mode change. |
| F10 | Controls: **New game** (same mode, keeps score) and **Change mode** (resets score). |
| F11 | **Change mode** asks for confirmation only if a game is in progress or the score is non-zero. |
| F12 | Theme toggle: Light (default) and Dark, labeled, showing its current state. |

### Computer difficulty
| Level | Behavior |
|-------|----------|
| Easy | Random empty cell. |
| Medium | Take a winning move if available, else block the human's win, else random. |
| Difficult | Minimax. Never loses. |

### Non-functional (policy-derived rules marked)
| ID | Requirement | Source |
|----|-------------|--------|
| N1 | No backend, no network calls, no tracking, no third-party hosts. | security |
| N2 | Fully keyboard-operable; cells are `<button>`; visible focus; logical tab order. | ux |
| N3 | WCAG AA contrast in both themes (4.5:1 text, 3:1 UI), computed and recorded, not assumed. | ux, brand |
| N4 | X and O distinguishable by shape, not color. | ux, brand |
| N5 | Status changes announced via `aria-live="polite"`. Icon-only controls have accessible names. | ux |
| N6 | Touch targets at least 44x44px. Usable at 360px width without horizontal scroll. | ux |
| N7 | Honor `prefers-reduced-motion`. Feedback animation under 300ms. | ux |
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
React and TypeScript (strict), built with Vite, npm, tested with Vitest (plus React Testing Library for the UI flow), linted with ESLint and Prettier. Plain CSS with custom properties for theming. No backend: the intent rules out networking, so FastAPI is not used here (deviation from nothing; the skill says not to add a backend to a client-only feature). Hosting on GitHub Pages, deployed from a GitHub Actions build of `dist/`. CI uses a least-privilege `permissions:` block and pinned actions.

### Layout
```
index.html  vite.config.ts  tsconfig.json  package.json  package-lock.json
src/
  logic/  game.ts  ai.ts            # framework-free
  components/  App.tsx  StartScreen.tsx  Board.tsx  Cell.tsx  Scoreboard.tsx  ThemeToggle.tsx
  hooks/  useTheme.ts  useGame.ts
  styles.css  main.tsx
tests/ game.test.ts  ai.test.ts  app.test.tsx
docs/ intent.md  spec.md  plan.md (Build)
policies/  brand-style  security-baseline  ux-standards  tech-stack
CLAUDE.md (Build)   .github/workflows/ (Test, Deploy)
```

### Data model (TypeScript)
```ts
type Player = 'X' | 'O';
type Cell = Player | null;
type Level = 'easy' | 'medium' | 'hard';
interface GameState { board: Cell[]; current: Player; status: 'playing'|'won'|'draw'; winner: Player|null; line: number[]|null }
applyMove(state: GameState, index: number): GameState   // immutable; invalid move returns same state
chooseMove(board: Cell[], player: Player, level: Level, rng?: () => number): number
```
`rng` is injectable so tests are deterministic. React components only render state and dispatch moves; they contain no game rules.

### Visual design (from brand-style)
Theme is applied with a `data-theme` attribute on the root element. Centered card on a tinted background; one indigo accent; 12px card radius; 8px spacing grid. Tokens (`--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--border`) hold the Light and Dark values defined in `policies/brand-style`. X is two crossing SVG strokes, O is an SVG ring, same stroke weight. Screens: Start (mode, then difficulty if Vs Computer) and Game (status, board, scoreboard, controls). Theme toggle in the header on both screens.

## 3. Acceptance criteria
- AC1: All 8 winning lines detected for X and O.
- AC2: Full board with no line is a draw.
- AC3: Playing into a taken cell changes nothing.
- AC4: Medium takes an immediate win, otherwise blocks an immediate human win.
- AC5: Difficult never loses: exhaustive test over all human move sequences.
- AC6: Easy only picks empty cells and is not always optimal over many seeded runs.
- AC7: First load is Light; toggling switches to Dark and the choice persists on reload.
- AC8: Both modes, all difficulties, and theme toggle completable by keyboard alone.
- AC9: No console errors; no network requests beyond own static files; no `innerHTML` or `dangerouslySetInnerHTML` in source (checked by grep in CI).
- AC10: No horizontal scroll at 360px; controls at least 44x44px.
- AC11: Every text/background token pair in both themes meets WCAG AA, verified by a script.
- AC12: Status updates are announced in an `aria-live` region.

## 4. Flagged concerns and waivers

### Waivers (decided by product owner)
- **W1: Content-Security-Policy waived.** `security-baseline` v1 asks for a CSP. Waived for this learning project: GitHub Pages cannot send CSP headers and a meta tag is only partial protection. The other security rules still apply. Revisit if the project ever handles user data or moves to hosting that can set headers.

### Concerns
1. **Policy skills are my first drafts.** I wrote them, not you, and I set the palette. Treat them as proposals; edit any rule you disagree with.
2. **Brand colors are unverified.** Contrast has not been computed for the token pairs. AC11 makes this a gate in Build, and values may change.
3. **Medium is beatable with a fork.** It only takes wins and blocks immediate threats. Intended, between Easy and Difficult.
4. **Confirm-on-change-mode (F11)** is my reading of the UX rule about resets. It adds a dialog to build; drop it if you want fewer moving parts. **Decision (Talha, 2026-12-10): keep.**
5. **Stack is heavier than the problem needs.** React, TypeScript and a build step are more than tic-tac-toe requires. Chosen deliberately to practice your real stack inside the SDLC, per `tech-stack` v1. **Decision (Talha, 2026-12-10): acknowledged, proceed.**
6. **Build step changes CI and deploy.** Deploy now means building `dist/` and publishing through Actions. Plan will cover this.
7. **Branch protection** may not be available on your GitHub plan for a public repo; it normally is. Verify before Deploy.

## 5. Open questions from intent, resolved
1. Stack and hosting: React + TypeScript + Vite on GitHub Pages, no backend.
2. Difficulty behavior: table above.
3. Theme default: Light; OS setting not followed, to match "default theme". Easy to change.
