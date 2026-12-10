import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests (plan T11). By default they build the app and run against
 * `vite preview` of the production build. Set E2E_BASE_URL to test a deployed
 * copy instead, e.g. the live GitHub Pages site after a deploy.
 */
const deployed = process.env.E2E_BASE_URL;
const ci = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    // Trailing slash matters: tests navigate with relative URLs like './'.
    baseURL: deployed ?? 'http://localhost:4173/tic-tac-toe/',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  ...(deployed
    ? {}
    : {
        webServer: {
          command:
            'npm run build && npm run preview -- --port 4173 --strictPort',
          url: 'http://localhost:4173/tic-tac-toe/',
          reuseExistingServer: !ci,
          timeout: 120_000,
        },
      }),
});
