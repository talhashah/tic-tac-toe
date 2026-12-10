# CLAUDE.md

Tic-tac-toe in React + TypeScript, built as a vehicle for practising the AI-native SDLC. Read these before changing anything:

- `docs/intent.md`: why this exists.
- `docs/spec.md` (v4): requirements (F*, N*), acceptance criteria (AC*), and waivers. The spec wins over this file.
- `docs/plan.md`: build tasks T0 to T13, in order, each mapped to its ACs.
- Policy skills in `.claude/skills/` (`tech-stack`, `security-baseline`, `ux-standards`, `brand-style`). `policies/` holds the same files and is the source of truth: change both together and bump the version.

## Commands

Node is managed with nvm and pinned in `.nvmrc`. If `node` isn't found, run `source ~/.nvm/nvm.sh && nvm use`.

| Command | What it does |
|---------|--------------|
| `npm ci` | Install exact versions from the lockfile |
| `npm run dev` | Dev server |
| `npm run typecheck` | CI gate 1: `tsc --noEmit` |
| `npm run lint` | CI gate 2: ESLint (also run `npm run format:check`) |
| `npm test` | CI gate 3: Vitest, once |
| `npm run build` | CI gate 4: production build to `dist/` |
| `npm run preview` | Serve `dist/` at `/tic-tac-toe/` |
| `npm run check:forbidden` | No `innerHTML`/`eval`/inline handlers/external URLs in source or `dist/` (run after build) |
| `npm run check:policy-sync` | `.claude/skills/` matches `policies/` |
| `npm run test:e2e` | Playwright browser tests (Chromium) against a production build; `E2E_BASE_URL=<url>` tests a deployed site instead. First time: `npx playwright install chromium` |
| `npm run check:contrast` | WCAG contrast of every token pair in both themes; rewrites `docs/contrast.md` (commit it) |

Run all four gates before opening a PR. CI (`.github/workflows/ci.yml`) runs them plus the checks above and `npm audit`. `main` is protected: every change goes through a PR, and the CI `verify` job must pass.

CI pins every action to a full commit SHA with the tag in a comment. Keep that form when updating; Dependabot opens the update PRs.

## Rules that are easy to break

- `src/logic/` is framework-free TypeScript: no React, no DOM, no `window`/`document`/`localStorage`. ESLint enforces this (spec N13).
- React components render state and dispatch moves; they contain no game rules. Game rules are in `src/logic/game.ts`, the computer player in `src/logic/ai.ts`, and session rules (modes, starter, score, F11 confirm) in `src/logic/session.ts`. `src/hooks/useGame.ts` adds only timing and randomness; pass `rng` in tests.
- Never use `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML`, `eval` or `new Function`. ESLint enforces this (N10, N11).
- Runtime dependencies are only `react` and `react-dom` (N10). Everything else is a dev dependency. Versions are exact (`.npmrc` has `save-exact=true`).
- No network requests, third-party hosts, web fonts or analytics (N1, N9).
- Colours only through the CSS custom properties in `src/styles.css` (N8, brand-style v2). Keep colour tokens as 6-digit hex. When you pair two tokens in a new way, add the pair to `PAIRS` in `scripts/check-contrast.ts`. `--border` is decorative; control boundaries use `--cell-border`. The one exception is `public/favicon.svg`, which can't read CSS variables and hard-codes the Light accent.
- The only storage key is `ttt-theme`, written only when the user toggles the theme (N12). Storage code lives in `src/theme.ts`. `public/theme-init.js` repeats the read logic so the theme applies before first paint; change both together. The build warns that `theme-init.js` "can't be bundled without type=module": that is expected, because it must stay a plain blocking script.
- Unit tests live in `tests/`. Logic tests run in Node. UI tests start with `// @vitest-environment jsdom`. jsdom has no real `<dialog>` modality, layout or network: anything that depends on those belongs in `e2e/` (Playwright).
- Vite `base` is `/tic-tac-toe/` for GitHub Pages. Don't hard-code root-relative asset paths in code.

## Versions (current stable at project start, 2026-12-10)

| Package | Version | Note |
|---------|---------|------|
| Node | 26 (LTS) | `.nvmrc`, `engines` |
| npm | 11 | |
| react, react-dom | 19.3.1 | runtime |
| vite | 8.4.2 | |
| @vitejs/plugin-react | 6.3.1 | |
| typescript | 6.0.3 | **Not 7.x:** typescript-eslint 8.75 supports TypeScript < 6.1 only. Move to 7 when typescript-eslint does. |
| vitest | 5.1.2 | |
| jsdom | 31.1.0 | |
| @testing-library/react / dom / user-event / jest-dom | 16.3.3 / 10.4.2 / 14.6.15 / 8.0.0 | |
| eslint, @eslint/js | 10.16.0, 10.0.1 | |
| typescript-eslint | 8.75.0 | `strictTypeChecked` |
| eslint-plugin-react-hooks | 7.1.1 | |
| eslint-config-prettier, prettier | 10.2.0, 3.10.2 | |
| globals, @types/* | see `package.json` | |

`eslint-plugin-react` is intentionally absent: its latest release doesn't support ESLint 10. Its `no-danger` check is covered by a `no-restricted-syntax` rule in `eslint.config.js`.
Playwright (`@playwright/test` 1.65.2, Chromium only) is a dev dependency for `e2e/`.
