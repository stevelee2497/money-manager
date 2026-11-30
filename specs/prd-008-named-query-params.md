# Named query params

> The param prefix changed from `:name` to `@name`; see prd-009.

## Problem
Backend handlers build SQL with positional `?` values and, for the filtered lists, assemble WHERE clauses dynamically in code. The full query is not readable in one place and the params are easy to misorder.

## Goals
- Every query in every handler is a complete, static SQL string (SELECT, WHERE, ORDER BY, LIMIT, ...) with `:name` params.
- `lib/db.ts` parses the SQL and injects the params from an object.

## Non-goals
- No API, response or behaviour change.
- No ORM or query-builder dependency.
- No raw identifier substitution (no `$token`).

## Users and stories
- As a developer, I want to read the whole query in one string with named params, so that I can review and change it without tracing code that builds it.

## Requirements
### Functional
- `stmt`, `first`, `all`, `run` in `lib/db.ts` take a params object instead of positional values: `all<Row>(db, "SELECT ... WHERE t.user_id = :userId AND (:type IS NULL OR t.type = :type)", { userId, type: q.type })`.
- The parser inside `stmt` replaces each `:name` with `?` and builds the ordered bind list. A name may repeat. `undefined` binds as NULL. A param name used in the SQL but missing from the object throws. Text inside string literals (e.g. `'12:30'`) is not treated as a param.
- Array values expand to `?,?,?` for `IN (:walletIds)`.
- Optional array filters use an explicit count param: `(:walletCount = 0 OR t.wallet_id IN (:walletIds))` with `walletCount: q.walletIds?.length ?? 0`; an empty or undefined array expands to a single `NULL` so the SQL stays valid.
- Optional scalar filters use `(:type IS NULL OR t.type = :type)`.
- ORDER BY is done in SQL with `CASE WHEN` branches on the validated order column and direction params, and LIMIT/OFFSET use `:limit` / `:offset`.
- `placeholders` is removed. The dynamic WHERE building in transactions list, transactions summary and transfers list is replaced by static queries.
- Every query in every handler converts, including simple `WHERE id = :id AND user_id = :userId`, inserts, updates and batch statements. Batches in transfers and wallet delete use the same `stmt`.

### Non-functional
- Ponytail rule: one small parser in `lib/db.ts`, no new dependency.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Param syntax | Named `:name` with array expansion | Full query readable in one string |
| Scope | Every query in every handler | Uniform style |
| ORDER BY | `CASE WHEN` branches in SQL | No raw identifier substitution, so no injection surface |
| Helper API | Params object in `stmt/first/all/run` | One code path, no separate `named()` |
| Optional arrays | Explicit count param | Avoids `?,? IS NULL` ill-formed SQL |

## API and data changes
None.

## Acceptance criteria
- [ ] No positional `?` queries or `placeholders` remain in `backend/src`.
- [ ] No query string is assembled by pushing WHERE clauses in code.
- [ ] `npm --prefix backend run typecheck` and `npm --prefix backend test` pass.

## Test plan
- New `backend/test/lib/db.test.ts` for the parser: `:name` replacement, repeated names, array expansion (including empty), `undefined` to NULL, missing param throws, `:` inside string literals ignored.
- Existing endpoint tests remain the regression net; no changes to them.

## Open questions
- None.
