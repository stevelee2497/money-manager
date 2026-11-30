# Use `@name` for SQL query params

## Problem
Backend SQL uses `:name` params (see prd-008). The team wants the `@name` prefix instead, in every query.

## Goals
- Every SQL param is written `@name` (e.g. `@walletCount`, `@userId`).
- `CLAUDE.md` documents `@name` as the convention.

## Non-goals
- No change to param names, bind order, array expansion, or query behaviour.
- No support for `:name` after the change.

## Users and stories
- As a backend developer, I want one param syntax (`@name`) across all queries, so that SQL reads consistently.

## Requirements
### Functional
- `parseSql` in `backend/src/lib/db.ts` matches `@name` instead of `:name`. Text inside string literals (e.g. `'a@b.com'`, `'12:30'`) is still left untouched.
- The missing-param error reads `Missing SQL param @name`.
- All SQL in `backend/src/features/**` and any other backend SQL (e.g. `src/index.ts`, `src/lib`) is converted from `:name` to `@name` for all params.
- Behaviour is unchanged: repeated names, array expansion (empty becomes `NULL`), `undefined` binds as NULL.
### Non-functional
- Ponytail rule: one syntax, no compatibility layer.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Migration | Hard cut, only `@name` | Less code, one syntax (Ponytail rule) |
| Docs | Update `CLAUDE.md` and note in prd-008 that the prefix is superseded | Keep conventions current |

## API and data changes
None. No HTTP or schema changes.

## Acceptance criteria
- [ ] No `:name` params remain in backend SQL strings.
- [ ] `parseSql` rejects nothing new, but `:name` is no longer treated as a param.
- [ ] `CLAUDE.md` backend conventions state that SQL uses `@name` params via `lib/db.ts`.
- [ ] prd-008 references this PRD for the prefix change.
- [ ] `npm --prefix backend run typecheck` and `npm --prefix backend test` pass.

## Test plan
- Update `backend/test/lib/db.test.ts`: `@name` replacement, repeated names, array expansion (incl. empty), `undefined` to NULL, missing param error message, `@` and `:` inside string literals ignored, `:name` no longer replaced.
- Existing feature tests (401, 400, 404, happy paths) must pass unchanged and cover the converted queries.

## Open questions
- None.
