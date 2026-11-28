import { defineConfig } from "@playwright/test";
import { environment } from "../frontend/src/environments/environment.development";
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
      // Fresh local D1/R2 on every run. AUTH0_JWKS makes the backend trust the tokens minted in auth.ts; the other vars
      // are pinned so a developer's .dev.vars cannot change them. --local-upstream keeps the route's custom domain out of request URLs.
      command: `rm -rf ${STATE_DIR} && npx wrangler d1 migrations apply jupiter-wallet-db --local --persist-to ${STATE_DIR} && npx wrangler dev --port ${API_PORT} --persist-to ${STATE_DIR} --local-upstream localhost:${API_PORT} --var "AUTH0_JWKS:$E2E_JWKS" AUTH0_DOMAIN:${environment.auth0Domain} AUTH0_AUDIENCE:${environment.auth0Audience} ALLOWED_ORIGINS:${WEB_URL}`,
      cwd: "../backend",
      port: API_PORT,
      env: { E2E_JWKS: jwks() },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    { command: "npm run dev", cwd: "../frontend", url: WEB_URL, reuseExistingServer: false, timeout: 180_000 },
  ],
});
