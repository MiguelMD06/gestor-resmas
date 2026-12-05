import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  workers: 1,
  reporter: 'line',
  use: { baseURL: 'http://localhost:4200' },
  projects: [{ name: 'Mobile Chrome', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } }],
  webServer: { command: 'npm start -- --port 4200', url: 'http://localhost:4200', reuseExistingServer: false, timeout: 120_000 },
});
