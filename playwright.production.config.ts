import { defineConfig, devices } from '@playwright/test';
import devConfig from './playwright.config';

const baseURL = 'http://127.0.0.1:4179';

export default defineConfig({
  ...devConfig,
  testDir: './tests/e2e-production',
  outputDir: 'test-results/production',
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
  workers: 1,
  use: { ...devConfig.use, baseURL, serviceWorkers: 'block' },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4179 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
