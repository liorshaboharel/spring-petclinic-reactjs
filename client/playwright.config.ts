import { defineConfig, devices } from '@playwright/test';

// Browser tests: start the backend and the client dev server from the current code,
// on ports of their own so they do not clash with servers a developer is running.
const BACKEND_PORT = 19966;
const CLIENT_PORT = 13000;

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  outputDir: 'test-results',
  use: {
    baseURL: `http://localhost:${CLIENT_PORT}`,
    trace: 'retain-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: `./mvnw -B -q spring-boot:run -Dspring-boot.run.arguments=--server.port=${BACKEND_PORT}`,
      cwd: '..',
      url: `http://localhost:${BACKEND_PORT}/petclinic/api/specialties`,
      timeout: 180000,
      reuseExistingServer: false
    },
    {
      command: 'node server.js',
      env: { PORT: String(CLIENT_PORT), API_SERVER: `http://localhost:${BACKEND_PORT}` },
      url: `http://localhost:${CLIENT_PORT}/dist/bundle.js`,
      timeout: 120000,
      reuseExistingServer: false
    }
  ]
});
