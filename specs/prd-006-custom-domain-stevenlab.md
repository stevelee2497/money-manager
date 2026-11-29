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
- `frontend/src/environments/environment.ts` `apiUrl` is `https://api.stevenlab.qd.je`. `environment.development.ts` is unchanged.
- `backend/wrangler.jsonc` `ALLOWED_ORIGINS` is `http://localhost:5173,https://stevenlab.qd.je` (old pages.dev origin removed).
- `backend/wrangler.jsonc` declares `"routes": [{ "pattern": "api.stevenlab.qd.je", "custom_domain": true }]`.
- `specs/prd-003-setup-and-deploy.md` examples and URLs are updated to the new domain.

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
1. Add `stevenlab.qd.je` as a zone in Cloudflare; copy the assigned nameservers.
2. At DigitalPlat (DNS / nameserver settings for the domain), replace the nameservers with the Cloudflare ones. Wait until the zone is Active.
3. Cloudflare Pages project: add custom domain `stevenlab.qd.je`.
4. Deploy the backend (`wrangler deploy`) so the `api.stevenlab.qd.je` custom domain is created.
5. Auth0 application: set Allowed Callback URLs, Allowed Logout URLs and Allowed Web Origins to `http://localhost:5173, https://stevenlab.qd.je`.
6. Rebuild and redeploy the frontend with the new `apiUrl`.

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
