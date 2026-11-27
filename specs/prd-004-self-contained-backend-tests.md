# Self-contained backend tests

## Problem
Backend tests in `backend/test/features/` lean on shared arrange helpers (`createWallet`, `createTransaction`, `systemCategoryId`, ...), used about 330 times. The helpers hide default payloads (names, `currency: "USD"`, `amount: 100`, dates), so a reader cannot see from a test body what data it depends on.

## Goals
- Every test shows all its arrangement, payloads and assertions in its own body.
- Shared helpers shrink to request/auth plumbing only.

## Non-goals
- No change to production code, API behaviour or test coverage.
- No change to test ids (`WALLETS-CREATE-001: ...`) or the one-file-per-endpoint layout.
- No frontend test changes.

## Users and stories
- As a developer, I want each test to read top to bottom without opening `helpers.ts`, so that I can understand what it verifies and why it fails.

## Requirements
### Functional
- Remove from `backend/test/helpers.ts`: `createWallet`, `createCategory`, `createTransaction`, `createTransfer`, `createIcon`, `getWallet`, `systemCategoryId`, `uniqueUser`, `NIL_ID`, `unknownId`, `today`, and `must`.
- Keep only `api`, `tokenFor` and the `ApiResult` type, since they are request and JWT plumbing.
- Arrange steps are plain `api(user, "POST", ...)` calls with literal payloads; ids come from `.body.id`.
- Each test creates its own user inline: `` const user = `auth0|${crypto.randomUUID()}`; ``.
- Use literal names, notes and dates (for example `name: "Main"`, `date: "2025-01-15"`). No random suffixes and no `today()`. Per-user isolation keeps fixed names safe.
- Nil and unknown ids are inline literals (the nil GUID string, `crypto.randomUUID()`).
- Tests that only need "some category" create one with `POST /categories` and a literal payload.
- Tests whose subject is a system category (for example the immutable 403 cases) look it up inline with `GET /categories?type=...` and `.find((c) => c.isSystem)`.
- Delete the file-local helpers `note()` (3 transaction test files) and `findCategory` (`update-category.test.ts`); use literals or an inline GET.
- Keep `pngBytes` and `formWith` local to `upload-icon-image.test.ts` as the one exception, because they build multipart bodies.
- Arrange calls are not status-checked; later assertions surface failures.

### Non-functional
- `npm --prefix backend run typecheck && npm --prefix backend test` passes with the same number of tests as before.
- Tests stay independent: no shared state between tests.
- Follow the Ponytail rule: duplicating a few lines beats a helper.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Helpers kept | `api`, `tokenFor` only | Plumbing, not data arrangement |
| Per-test user | Inline `auth0\|${crypto.randomUUID()}` | Independence with nothing hidden |
| Names and dates | Literals | Isolation per user makes them safe, and they are readable |
| "Some category" | `POST /categories` with literal payload | One call instead of two, no dependence on seed data |
| System category | Inline GET lookup, only when it is the subject | Keeps seed-data dependence explicit |
| Local helpers | Delete `note`/`findCategory`; keep `pngBytes`/`formWith` | Multipart construction is too noisy to repeat |
| Arrange checks | None | Less code; assertions catch failures |

## Acceptance criteria
- [ ] `helpers.ts` exports only `api`, `tokenFor` and `ApiResult`.
- [ ] No test imports a removed helper.
- [ ] No `today()`, `uniqueUser()` or random-suffix names remain in tests.
- [ ] Test count and test ids are unchanged.
- [ ] `npm --prefix backend run typecheck && npm --prefix backend test` is green.

## Test plan
This is a refactor of the tests themselves. The existing cases (401, validation 400, ownership 404, happy path) must all still pass unchanged in behaviour.

## Open questions
- Is `CLAUDE.md`'s Testing section, which mentions `uniqueUser()` and the arrange helpers in `test/helpers.ts`, to be updated as part of this change? This was not discussed, but it would be stale afterwards.
