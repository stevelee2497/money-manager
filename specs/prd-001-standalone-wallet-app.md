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
API contract: see PRD-002.

### Database tables (D1 / SQLite, `backend/migrations/0001_init.sql`)
Common to all tables: `id` is a text GUID primary key, `created_at` is required, `updated_at` is nullable. Dates are `yyyy-MM-dd` text. Enum values are strings.

```mermaid
erDiagram
  wallets {
    text id
    text user_id
    text name
    real initial_balance
    text currency
    text icon
  }
  categories {
    text id
    text user_id
    text name
    text type
    text icon
    int is_system
  }
  icons {
    text id
    text user_id
    text value
    text name
    text grp
    int sort_order
    int is_system
  }
  transactions {
    text id
    text user_id
    text wallet_id
    text category_id
    real amount
    text type
    text date
    text note
    int is_transfer
  }
  transfers {
    text id
    text user_id
    text from_wallet_id
    text to_wallet_id
    text from_transaction_id
    text to_transaction_id
    real amount
    text date
    text note
  }
  wallets ||--o{ transactions : "wallet_id, cascade"
  categories |o--o{ transactions : "category_id"
  wallets ||--o{ transfers : "from_wallet_id, cascade"
  wallets ||--o{ transfers : "to_wallet_id, cascade"
```

`0002_seed.sql` seeds the system categories and icons.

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
