// Starts the backend on a fresh local D1/R2. A node script instead of a shell command so it behaves the same on Windows, macOS and Linux.
import { spawn, spawnSync } from "node:child_process";
import { rmSync } from "node:fs";

const { E2E_STATE_DIR, E2E_API_PORT, E2E_JWKS, E2E_AUTH0_DOMAIN, E2E_AUTH0_AUDIENCE, E2E_WEB_URL } = process.env;
const wrangler = [process.execPath, "node_modules/wrangler/bin/wrangler.js"];
const run = (args, runner) => runner(wrangler[0], [wrangler[1], ...args], { stdio: "inherit" });

rmSync(E2E_STATE_DIR, { recursive: true, force: true });
const migrate = run(["d1", "migrations", "apply", "jupiter-wallet-db", "--local", "--persist-to", E2E_STATE_DIR], spawnSync);
if (migrate.status !== 0) process.exit(migrate.status ?? 1);

// AUTH0_JWKS makes the backend trust the tokens minted in auth.ts; the other vars are pinned so a developer's .dev.vars cannot change them.
// --local-upstream keeps the route's custom domain out of request URLs.
const dev = run(
  ["dev", "--port", E2E_API_PORT, "--persist-to", E2E_STATE_DIR, "--local-upstream", `localhost:${E2E_API_PORT}`, "--var", `AUTH0_JWKS:${E2E_JWKS}`, `AUTH0_DOMAIN:${E2E_AUTH0_DOMAIN}`, `AUTH0_AUDIENCE:${E2E_AUTH0_AUDIENCE}`, `ALLOWED_ORIGINS:${E2E_WEB_URL}`],
  spawn,
);
dev.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => dev.kill(signal));
