import { defineConfig } from "@playwright/test";
import { environment } from "../frontend/src/environments/environment.e2e";
import { jwks } from "./auth";

const STATE_DIR = "../e2e/.state";
const API_PORT = new URL(environment.apiUrl).port;
const WEB_URL = "http://localhost:5173";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: WEB_URL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: [
    {
      command: "node ../e2e/api-server.mjs",
      cwd: "../backend",
      port: API_PORT,
      env: { E2E_STATE_DIR: STATE_DIR, E2E_API_PORT: API_PORT, E2E_JWKS: jwks(), E2E_AUTH0_DOMAIN: environment.auth0Domain, E2E_AUTH0_AUDIENCE: environment.auth0Audience, E2E_WEB_URL: WEB_URL },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    { command: "npx ng serve --configuration e2e", cwd: "../frontend", url: WEB_URL, reuseExistingServer: false, timeout: 180_000 },
  ],
});
