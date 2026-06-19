import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';

/**
 * Playwright config for QuizClash E2E.
 *
 * The webServer boots the FULL app from the repo root: it first seeds the SQLite
 * DB (idempotent upserts) then runs `npm run dev`, which starts the API on :3001
 * and the web app on :3000. Playwright waits on the web URL before the suite runs.
 */
const REPO_ROOT = resolve(__dirname, '..', '..');
const WEB_URL = 'http://localhost:3000';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: 'list',
  timeout: 60_000,
  expect: { timeout: 15_000 },

  use: {
    baseURL: WEB_URL,
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    command: 'npm run prisma:seed && npm run dev',
    cwd: REPO_ROOT,
    url: WEB_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
