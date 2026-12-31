import { defineConfig, devices } from '@playwright/test';

// Tests run against the production build, under a sub-path as on GitHub Pages.
const port = 4173;
const basePath = '/azul/';
const url = `http://localhost:${port}${basePath}`;
const inCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: inCI,
  retries: inCI ? 1 : 0,
  reporter: inCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, trace: 'retain-on-failure' },
  // Playwright can only test service workers in Chromium.
  projects: [{ name: 'android-chrome', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    env: { BASE_PATH: basePath },
    url,
    reuseExistingServer: false,
  },
});
