import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.e2e.ts', // keeps Vitest (unit tests) from picking these up
  timeout: 60_000,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173/',
    viewport: { width: 1400, height: 1000 },
    trace: 'off',
    // Locally CHROMIUM_PATH can point at an already installed Chromium; CI installs its own.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  // Tests run against the production build: `npm run build` first.
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
