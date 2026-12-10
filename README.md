# Tic-Tac-Toe

**Play it: https://talhashah.github.io/tic-tac-toe/**

Play against the computer (Easy, Medium or Difficult) or a friend on the same device, in a light or dark theme. It works with a keyboard and a screen reader, and on a phone.

A learning project for the Claude AI-Native SDLC Playbook. See `docs/intent.md` for why it exists, `docs/spec.md` for what it does, and `docs/plan.md` for how it was built.

## Development

Requires Node 26 (see `.nvmrc`; with nvm, run `nvm install && nvm use`).

```sh
npm ci
npm run dev        # start the dev server
npm test           # run the tests
npm run build      # production build in dist/
```

See `CLAUDE.md` for all commands and project rules, and `docs/plan.md` for the build plan.

## Deploys

Every merge to `main` runs `.github/workflows/deploy.yml`:
1. All CI gates again on the merged commit.
2. Build.
3. Deploy to GitHub Pages **after approval** of the `github-pages` environment (Actions tab → the waiting run → *Review deployments*).
4. Browser tests against the live site.

To roll back, revert the PR, or re-run the Deploy workflow on an earlier commit with *Run workflow*.
