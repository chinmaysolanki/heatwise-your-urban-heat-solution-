import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const MOCK = 4010;

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    channel: process.env.PW_CHANNEL || undefined,
  },
  webServer: [
    { command: `node e2e/mock-open-meteo.mjs`, port: MOCK, reuseExistingServer: true, env: { MOCK_PORT: String(MOCK) } },
    {
      command: `npx next dev -p ${PORT}`,
      port: PORT,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
      env: {
        DATABASE_URL: "pglite:./.data/e2e-" + Date.now(),
        BETTER_AUTH_SECRET: "e2e-secret-e2e-secret-e2e-secret-1234",
        BETTER_AUTH_URL: `http://localhost:${PORT}`,
        OPEN_METEO_ARCHIVE_URL: `http://localhost:${MOCK}`,
        OPEN_METEO_GEOCODING_URL: `http://localhost:${MOCK}`,
        OPENAI_API_KEY: "",
      },
    },
  ],
});
