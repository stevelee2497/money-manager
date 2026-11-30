# Frontend RxJS data layer

## Problem
The frontend data layer is hand-rolled: `Api.request()` wraps `fetch` in promises, attaches the Auth0 token, parses JSON and shows error toasts itself, and every caller checks a `{ data, error }` result. Pages use promise-based `resource()`. This duplicates what Angular's `HttpClient` and interceptors provide, and offers no request cancellation.

## Goals
- Replace `fetch` with `HttpClient`; `Api` methods return `Observable<T>`.
- Move token attachment and error toasts into functional interceptors.
- Read data with `rxResource`; run writes with `subscribe` + `takeUntilDestroyed`.
- Add unit tests for the new data layer; update docs.

## Non-goals
- Backend changes (API contract unchanged).
- Reactive forms; modals keep `[(ngModel)]` bound to signals.
- Broader framework audit (templates, accessibility, etc.).
- Streams-everywhere state (`combineLatest` + `toSignal` page state).

## Users and stories
- As a developer, I want the API client built on `HttpClient` and interceptors, so that auth and error handling live in one place and follow Angular conventions.
- As a user, I want the app to behave exactly as today, so that the refactor is invisible.

## Requirements
### Functional
- `provideHttpClient(withInterceptors([baseUrlInterceptor, authInterceptor, errorInterceptor]))` in `main.ts`.
- `baseUrlInterceptor` (functional) prefixes relative request paths with `${environment.apiUrl}/api`, so `Api` methods use paths like `/wallets`.
- `authInterceptor` (functional) attaches `Authorization: Bearer <token>` via `getAccessTokenSilently`. If the token cannot be obtained, it calls `loginWithRedirect()` and never completes (current behaviour preserved).
- `errorInterceptor` shows the error toast via `ToastService` and rethrows the `HttpErrorResponse`; `apiError(error)` extracts the `ApiError` (generic `NETWORK_ERROR` when the server is unreachable). The old `silent` option had no caller, so it is dropped rather than ported to an `HttpContext` token.
- `Api` methods return `Observable<T>`; one method per endpoint is kept. `{ data, error }` / `ApiResult` is removed.
- `uploadIcon` builds its `FormData` directly (drop the `reduce`).
- Reads (`wallets`, `categories`, `transactions`, `summary`, `icons`) use `rxResource({ params, stream })`; refresh via `.reload()`.
- Writes (create / update / delete / transfer / upload) use `subscribe` with `takeUntilDestroyed`; success handling moves into the `next` callback, failure into `error` where the UI needs it (toast is already shown by the interceptor).
- Debounced inputs (if any) use `toObservable` with `debounceTime`/`switchMap`.

### Non-functional
- Zoneless, OnPush and signals conventions unchanged.
- Only the frontend changes; no new dependencies (`@angular/common/http` and `rxjs` are already available).

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Direction | Full RxJS (`HttpClient`, interceptors, `rxResource`) | Idiomatic Angular; cancellation; removes hand-written request code |
| Error handling | Observable errors; interceptor toasts; callers read `apiError(error)` | Idiomatic; avoids keeping the `{ data, error }` shape |
| Component consumption | `rxResource` reads, `subscribe` + `takeUntilDestroyed` writes | Keeps signals-first templates and `.reload()` pattern |
| Auth | Own functional interceptor | Preserves `loginWithRedirect` fallback, which the Auth0 interceptor does not |
| Base URL | Own `baseUrlInterceptor` | Removes `apiUrl` repetition from every call (pattern borrowed from takumo-ui) |
| Reads vs hand-built streams | `rxResource`, no DAO/service/converter layers | Built-in loading, cancellation and `.reload()`; API JSON is already view-ready (Ponytail rule) |
| Scope | Data layer only (+ tests, docs) | Forms are a separate refactor; E2E is the safety net |

## UI changes
None visible. Call sites in pages and modals (wallets, categories, icon library, transaction/transfer/wallet/category/icon modals) change from `await` + `res.error` checks to observables.

## Acceptance criteria
- [x] `Api` uses `HttpClient`; no `fetch` or `firstValueFrom` token code remains in `api.service.ts`.
- [x] Token interceptor attaches the bearer token and redirects to login when silent refresh fails.
- [x] Error interceptor toasts failures.
- [x] All `resource()` data loads use `rxResource`.
- [x] All writes use `takeUntilDestroyed`; no leaked subscriptions.
- [x] `npm --prefix frontend run build` and `npm --prefix frontend test` pass.
- [x] `npm --prefix e2e test` passes (specs unchanged; only the server start command is made cross-platform).
- [x] `CLAUDE.md` frontend conventions updated (no more "no `HttpClient`", `Api` returns observables, `rxResource`); related specs/docs updated.

## Test plan
- Frontend unit (`*.test.ts`, Vitest + `provideHttpClientTesting`):
  - `baseUrlInterceptor`: prefixes relative paths with the API base URL.
  - `authInterceptor`: adds bearer header; on token failure triggers `loginWithRedirect`.
  - `errorInterceptor`: toasts on error; error is rethrown.
  - `Api`: URL/method/body per representative endpoints; query string building; `uploadIcon` sends `FormData`.
- E2E: existing journeys must pass unchanged (no new user-facing feature).
- Backend: none (no change).

## Open questions
None. Call sites needing more than the toast (modals) show `apiError(error).message` inline and stay open on failure.

## Windows E2E
The E2E backend command used bash-only syntax (`rm -rf`, `$E2E_JWKS`) and failed on Windows. It now runs `e2e/api-server.mjs`, a node script that works on every OS, with settings passed as `E2E_*` env vars from `playwright.config.ts`.
