# Migrate to the stevenlab.qd.je domain

## Problem
The app is served from `money-manager-e4c.pages.dev` (frontend) and `api-wallet.quoctran.qzz.io` (API). The owner registered `stevenlab.qd.je` (DigitalPlat, expires 2027-11-29) and wants the app to live there.

## Goals
- Frontend served at `https://stevenlab.qd.je`.
- API served at `https://api.stevenlab.qd.je`.
- Login, CORS and API calls work on the new origins.

## Non-goals
- Keeping the old origins working during a transition.
- Changing the Auth0 audience (`https://jupiter-wallet-api`).
- Any feature, API or data change.

## Users and stories
- As the owner, I want the app on my own domain, so that URLs are stable and branded.

## Requirements
### Functional
- Frontend is served at `https://app.stevenlab.qd.je` (CNAME `app` -> `money-manager-e4c.pages.dev.` at DigitalPlat; the zone stays on DigitalPlat DNS).
- The API stays on `https://jupiter-wallet-api.stevelee2497.workers.dev` (Worker custom domains need a Cloudflare-hosted zone), so `environment.ts` `apiUrl` is unchanged.
- `backend/wrangler.jsonc` `ALLOWED_ORIGINS` is `http://localhost:5173,https://app.stevenlab.qd.je` (old pages.dev origin removed).
- `specs/prd-003-setup-and-deploy.md` examples and URLs are updated to the new frontend domain.

### Non-functional
- No secrets committed. Only values already public in `environment.ts` reach the browser.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| DNS hosting | Delegate `stevenlab.qd.je` nameservers to Cloudflare | Worker custom domains and a Pages apex domain require a Cloudflare-hosted zone; DigitalPlat DNS allows CNAMEs only |
| Frontend host | Apex `stevenlab.qd.je` (Cloudflare Pages custom domain) | Apex is possible once the zone is on Cloudflare |
| API host | `api.stevenlab.qd.je` (Worker custom domain) | Requested subdomain |
| Old URLs | Clean cutover: drop old origins from CORS and Auth0 | Simplest; no transition requested |
| Auth0 audience | Unchanged | It is an identifier, not a URL; changing it adds work and invalidates sessions |
| API domain attach | Declared in `wrangler.jsonc` routes | Reproducible on deploy; Cloudflare creates DNS record and certificate |

## API and data changes
None.

## Manual steps (outside the repo)
1. DigitalPlat DNS: CNAME `app` -> `money-manager-e4c.pages.dev.` (trailing dot).
2. Cloudflare Pages project: add custom domain `app.stevenlab.qd.je` and wait for Active.
3. Deploy the backend (`wrangler deploy`) so the new `ALLOWED_ORIGINS` applies.
4. Auth0 application: set Allowed Callback URLs, Allowed Logout URLs and Allowed Web Origins to `http://localhost:5173, https://app.stevenlab.qd.je`.

## UI changes
None.

## Acceptance criteria
- [ ] `https://stevenlab.qd.je` loads the app and deep links (for example `/categories`) work.
- [ ] `curl https://api.stevenlab.qd.je/api/wallets` returns `401`.
- [ ] Login via Auth0 succeeds from `https://stevenlab.qd.je` and wallets load with no CORS errors.
- [ ] The old pages.dev origin is rejected by CORS and no longer listed in Auth0.
- [ ] No references to the old hosts remain in the repo (config, specs).

## Test plan
- No new automated tests: configuration only. Run the existing suites before finishing (`backend typecheck` and `test`, `frontend build` and `test`, `e2e test`); E2E uses `localhost`, so it is unaffected.
- Manual check of the acceptance criteria after deploy.

## Open questions
- None.
