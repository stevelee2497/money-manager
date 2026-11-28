# End-to-end UI test project

## Problem
Backend tests (vitest) and frontend unit tests do not prove the app works as a user sees it. There is no automated check that drives the real UI against the real backend, so future tasks have no end-to-end verification phase.

## Goals
- A separate `e2e/` project whose tests are all UI tests that act like a real user (create icon, create wallet, and so on).
- Usable as the standard verification step for every future task.
- Isolated, deterministic, fast, and runnable fully in parallel.

## Non-goals
- Driving the real Auth0 hosted login page or calling real Auth0 (including sign-out, which redirects to Auth0).
- Testing against deployed (Pages/Worker) environments, and a `BASE_URL` switch.
- Cross-browser coverage (Chromium only).
- Gating `publish.yml` deploys on E2E.
- Re-testing API rules already covered by backend tests (401, field validation, ownership 404). E2E covers journeys and UI behaviour.

## Users and stories
- As a developer, I want one command to run user-journey tests, so that I can verify a task end to end before finishing.
- As a reviewer, I want E2E results on every pull request, so that UI regressions are caught before merge.

## Requirements
### Functional
- Playwright (`@playwright/test`) in top-level `e2e/` with its own `package.json`; Chromium only.
- Playwright `webServer` starts the backend (`wrangler dev`, local D1 and R2, fresh state directory, migrations applied) and the frontend dev server (`localhost:5173`, `apiUrl` `http://localhost:8787` from `environment.development.ts`).
- The backend is started with `AUTH0_JWKS` (the existing test-only override) plus pinned `AUTH0_DOMAIN`, `AUTH0_AUDIENCE` and `ALLOWED_ORIGINS`, so a developer's `.dev.vars` cannot change the run. `--local-upstream` keeps the route's custom domain out of request URLs (uploaded icon URLs point at the local server).
- `auth.ts` generates a throwaway RS256 keypair once, in the Playwright main process; it is passed to workers and servers through the environment. Tokens are signed with `node:crypto` (no extra dependency).
- Each test gets a unique `auth0|<uuid>` user. The `page` fixture seeds the Auth0 SDK localStorage cache (access token, id token, user entry) and the `auth0.<clientId>.is.authenticated` cookie, so the app loads signed in and never redirects to Auth0. Auth0 config values are read from `environment.development.ts`.
- Requests to the Auth0 tenant are aborted and recorded; a test fails if any reached it.
- Arrange data (wallets, categories, transactions, icons) through the API with the `create` fixture; act and assert only through the UI (roles, titles, placeholders, visible text). A journey that is the subject of the test (for example "create a wallet") is done through the UI.
- Coverage is the whole app, including edge cases: auth shell, icons, wallets, categories, transactions (income and expense, balances), transfers.
### Non-functional
- Tests are independent and run fully in parallel against one local backend; no DB reset between tests (every query is owner-scoped by `user_id`). Assertions only cover data the test created, because system rows are shared.
- Test data is literal and synthetic (names, notes, dates); the only random value is the user sub.
- No secrets and no Auth0 credentials are needed.
- Ponytail rule: no abstraction before the third use; the only dependencies are `@playwright/test` and `@types/node`.
- No `networkidle` and no sleeps; rely on Playwright auto-waiting. Trace on failure, screenshot on failure.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Login | Bypass UI; seed SDK cache with self-minted tokens | Hosted Auth0 login is third-party UI; avoids secrets and rate limits |
| Token issuer | Fake keypair + local `AUTH0_JWKS` | Exercises the real backend verification code, fully deterministic |
| Auth0 guard | Abort and record every request to the tenant | Proves "never contacts real Auth0" in every test |
| Environment | Local stack auto-started by Playwright | Isolated, free to wipe, verifies the working tree before merge |
| Tool and place | Playwright in `e2e/`, Chromium only | Separate project; built-in webServer, traces, screenshots |
| Isolation | Per-test unique user, parallel | Owner scoping makes tests independent without resets |
| Arrangement | API for setup, UI for the subject | Fast, less flaky; backend tests already arrange through the API |
| Scope | Everything incl. transfers and edge cases | Suite should be a complete verification gate |
| Where it runs | CLAUDE.md checklist and separate `e2e.yml` on PRs | Does not block deploys; still protects merges |

## API and data changes
None. No new endpoints or migrations.

## UI changes
None. Selectors use roles, titles and placeholders; the form labels are not associated with their inputs, so fields are found by placeholder and selects by their label's sibling.

## Acceptance criteria
- [x] `npm --prefix e2e test` starts both servers, runs all specs headless in Chromium, and exits non-zero on failure.
- [x] Tests never contact real Auth0 and need no credentials (enforced by the fixture).
- [x] Specs cover auth shell, icons, wallets, categories, transactions and transfers, including validation/edge cases.
- [x] Tests pass when run in parallel and repeatedly (`--repeat-each=3 --workers=4`).
- [x] Failures keep a trace and screenshot.
- [x] CLAUDE.md "Before finishing" lists the E2E command, and its layout and testing sections describe `e2e/`.
- [x] `.github/workflows/e2e.yml` runs the suite on pull requests; `publish.yml` is unchanged.

## Test plan
Ids are `E2E-<AREA>-NNN`, one spec per journey in `e2e/tests/`.
- Auth shell (`auth-shell.spec.ts`): anonymous visitor is sent to Auth0 login; seeded user sees the shell; top bar navigation; dark mode toggle persists; a failing API call shows its error.
- Icons (`icons.spec.ts`): emoji icon shows in the library and the wallet picker; name/value validation; image upload served by the backend; SVG path icon; edit and delete; system icons locked; custom icon used by a wallet.
- Wallets (`wallets.spec.ts`): create with balance and icon; validation; edit (opening balance locked); delete and cancel; total balance and selection; 375px layout; second user sees none of the first user's data.
- Categories (`categories.spec.ts`): create expense and income; validation; edit (type locked); delete; system categories immutable; new category usable in a transaction.
- Transactions (`transactions.spec.ts`): add expense and income with balance updates; validation; categories follow the type; edit; delete; type filters; 375px form.
- Transfers (`transfers.spec.ts`): transfer updates both balances; source/destination/amount validation; source excluded from destinations; single wallet cannot transfer.

## Resolved questions
- Auth0 SDK cache (`@auth0/auth0-spa-js` 2.30, localStorage, refresh tokens): `@@auth0spajs@@::<clientId>::<audience>::openid profile email offline_access` holds `{ body: { access_token, id_token, decodedToken, expires_in, audience, scope, client_id }, expiresAt }`, `@@auth0spajs@@::<clientId>::@@user@@` holds `{ id_token, decodedToken }`, plus the `auth0.<clientId>.is.authenticated` cookie. This worked first try, so the `page.route` fallback is only used as the guard. If the SDK is upgraded and the shape changes, `E2E-AUTH-002` fails first.
- Layout: one spec per journey, ids `E2E-<AREA>-NNN`.
- Playwright browser cache in CI: yes, `~/.cache/ms-playwright` keyed on `e2e/package-lock.json`.

## Follow-ups (not in this PRD)
- `npx playwright init-agents` (planner, generator, healer) and a seed test, if agent-written tests are wanted.
- A nightly smoke test against a deployed preview with a real Auth0 test tenant.
