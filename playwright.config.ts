import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" },
  webServer: {
    command: "npm run dev -- --port 3100",
    url: "http://127.0.0.1:3100",
    env: {
      APP_MODE: "demo",
      APP_ORIGIN: "http://127.0.0.1:3100",
      BACHAT_TEST_SERVER: "1",
      SARVAM_API_KEY: "",
    },
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
