# Backend features folder split

## Problem
Each file in `backend/src/features/` mixes types, schemas, SQL and every handler of a resource (e.g. `transactions.ts` has 6 handlers, 4 schemas and helpers in one file). Hard to navigate and review.

## Goals
- One folder per feature (wallets, transfers, transactions, categories, icons) with one file per handler.
- Each file holds only the logic it needs.

## Non-goals
- No API, SQL, response or behaviour change.
- No new tests, no new dependencies, no new abstractions.

## Users and stories
- As a developer, I want each endpoint in its own file, so that I can find and change it without scanning a large file.

## Requirements
### Functional
- `features/<name>/` for all five features, replacing `features/<name>.ts`.
- Per feature, files named `<name>.<handler>.ts`. Transactions: `transactions.list.ts`, `transactions.summary.ts`, `transactions.get.ts` (by id), `transactions.post.ts`, `transactions.patch.ts`, `transactions.delete.ts`. Other features follow the same pattern for their own handlers (wallets also `config`; icons also `upload` and `file`).
- Handler files export plain handler functions (e.g. `listTransactions`, `createTransaction`) typed with `AppContext`. Route wiring (paths, order, e.g. `/summary` before `/:id`) lives in `features/<name>/index.ts`, which exports the router (e.g. `transactions`).
- Each handler's zod schema stays in its own handler file.
- No `*.types.ts` or `*.helpers.ts` files. The only shared code is the row type (`CategoryRow`, `IconRow`, `WalletRow`, `TransferRow`, `TxRow`), defined and exported in the feature's `index.ts` and imported type-only by handlers.
- Everything else (mappers, `SELECT` constants, `findEditable`, ownership checks, filter building) is duplicated into each handler that needs it. Ownership lookups may use a narrower query than before, with identical 404/400 behaviour.
- `src/index.ts` imports stay `./features/<name>` (resolve to folder `index.ts`).

### Non-functional
- Follows the Ponytail rule: duplicate before abstracting; no barrel files beyond each folder's `index.ts`.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Scope | All five features | Consistent structure |
| Granularity | One file per handler | Each file holds only its schema/SQL |
| Wiring | Handler functions exported, routes wired in `index.ts` | User choice; paths and order visible in one place |
| Shared code | No helpers/types files; row type in `index.ts`, rest duplicated | User choice: self-contained handler files |

## API and data changes
None.

## Acceptance criteria
- [ ] No `features/<name>.ts` files remain; five feature folders exist.
- [ ] Every route path, method and order unchanged.
- [ ] `npm --prefix backend run typecheck` passes.
- [ ] `npm --prefix backend test` passes unchanged.

## Test plan
Pure refactor: existing backend tests and typecheck are the safety net; no tests added or changed.

## Open questions
None.
