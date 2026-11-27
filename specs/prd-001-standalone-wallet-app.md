# Standalone wallet app

## Problem
Wallet and transaction management lives inside the .NET SourceBase system (web to API). It cannot be developed, tested or deployed on its own. This project is a separate, wallet-only version of it, living here temporarily during development and migration and to be moved to its own repository later.

## Goals
- Migrate all wallet and transaction functionality from SourceBase.Web into a standalone website.
- Deploy on Cloudflare free services: Pages (front end), Workers (back end), SQLite (D1) for the database.
- Keep the UI looking exactly like the existing .NET system.
- Migrate all existing .NET tests, adapted to the TypeScript Workers and SQLite, to keep behaviour and coverage.
- Keep the project simple in both front end and back end (the Ponytail rule), documented in a `jupiter-wallet` skill file.
- Provide a step-by-step guide for setup, local run and Cloudflare deployment (see PRD-003).

## Non-goals
- Other modules and functionality of the .NET system.
- Any dependency on other modules in the system.

## Users and stories
- As a user, I want to manage wallets and transactions on a standalone site, so that I don't need the full SourceBase system.
- As a user, I want to log in with Auth0, so that my data is private to me.
- As a developer, I want scripts and configs for local dev, testing and deployment, so that I can work on the wallet module independently.

## Requirements
### Functional
- Front end sends all requests to the back end through API endpoints (contract in PRD-002).
- No left sidebar. The top navigation bar has 2 icons:
  - Home: the wallets page (all wallets, transactions, charts and buttons).
  - Categories: manage transaction categories, including icon upload.
- Back end (TypeScript Workers) handles all API requests, business logic and SQLite access.
- Authorization uses Auth0 instead of the .NET authentication mechanism.
### Non-functional
- Two folders: `frontend` (components, pages, front-end logic) and `backend` (Workers, API endpoints, database access).
- A README gives an overview, structure and setup instructions so new developers can start quickly.
- Dev environment needs Node.js, npm and Cloudflare Wrangler.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Front-end technology | Originally React; now Angular (standalone, signals, zoneless) | See `CLAUDE.md` |
| Complexity | Simplest option that works | The ultimate rule of the project |

## API and data changes
See PRD-002.

## UI changes
Same look as the existing .NET UI; top bar with Wallets and Categories icons only.

## Acceptance criteria
- [ ] Wallet and transaction features from SourceBase.Web work in the standalone app.
- [ ] UI matches the .NET system.
- [ ] Deployed on Cloudflare Pages + Workers + D1.
- [ ] Login works through Auth0.
- [ ] Migrated tests pass.

## Test plan
Migrate all .NET tests to vitest (backend in the Workers runtime, frontend with jsdom), keeping the original test ids.

## Open questions
- None.
