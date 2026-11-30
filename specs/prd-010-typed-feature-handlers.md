# Typed request/response and `*Handler` exports per feature file

> Update: the request/response types were removed afterwards as redundant (unused, and not shared with the frontend). Only the `<verb>Handler` rename remains.

## Problem
Each file in `backend/src/features/<resource>/` exports a handler named `<verb><Resource>` (e.g. `summarizeTransactions`) and keeps its input and output shapes implicit (a zod schema in the file, an inline object passed to `ok()`). The contract of an endpoint is not visible at a glance.

## Goals
- Every endpoint file declares its request and response types next to the handler.
- Every exported handler is named `<verb>Handler`.

## Non-goals
- No change to routes, status codes, validation rules or JSON shapes.
- No shared type package, no sharing of types with the frontend.
- No new dependency.

## Users and stories
- As a backend developer, I want an endpoint's request and response types in its own file, so that I can read the contract without tracing the handler body.

## Requirements
### Functional
- In each `backend/src/features/<resource>/<resource>.<action>.ts` file:
  - Export `<Verb>Request`: `z.infer` of the file's zod schema (body or query). Omit it when the endpoint has no body or query.
  - Export `<Verb>Response`: the type of the data passed to `ok(c, ...)`. Omit it when the endpoint returns no data.
  - Rename the exported handler to `<verb>Handler` and update `index.ts` imports and route registrations.
- Example (`transactions.summary.ts`): `SummarizeRequest`, `SummarizeResponse`, `summarizeHandler` (was `summarizeTransactions`).
- Handler renames (verb kept, resource noun dropped): `createHandler`, `listHandler`, `getHandler`, `updateHandler`, `deleteHandler`, `summarizeHandler`, `configureHandler`, `uploadHandler`, `serveHandler`.
- The response type is used to type the value passed to `ok()`, so the compiler checks the shape.
- Existing row types (e.g. `TxRow` in `index.ts`) stay where they are.
### Non-functional
- Ponytail rule: types are plain `type` aliases in the same file, no abstractions or helper generics.
- Update `CLAUDE.md` backend conventions with the new naming.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Type casing | PascalCase (`SummarizeRequest`) | TypeScript convention; the lowercase in the original example read as informal. |
| Handler name | `<verb>Handler`, resource noun dropped | Matches the requested `summarizeHandler`; the file path already names the resource. |
| Request type source | `z.infer` of the existing schema | One source of truth, no duplicated shape. |
| Endpoints without input or output | Omit the type | No empty or placeholder types (Ponytail rule). |

## API and data changes
None. Types and names only.

## Acceptance criteria
- [ ] Every feature action file exports `<verb>Handler`; no `<verb><Resource>` handler names remain.
- [ ] Every endpoint with a body or query exports `<Verb>Request`; every endpoint returning data exports `<Verb>Response`.
- [ ] `index.ts` files register the renamed handlers and routes are unchanged.
- [ ] `CLAUDE.md` documents the convention.
- [ ] `npm --prefix backend run typecheck` and `npm --prefix backend test` pass with no test changes.

## Test plan
No new tests: behaviour is unchanged, and the existing backend suite (401, 400, 404, happy paths) plus typecheck guard the rename and typing.

## Open questions
- Naming style was not confirmed by the user; the PascalCase default above was assumed. Switch to the literal lowercase `summarizeRequest` / `summarizeResponse` if preferred.
- Should path params (`:id`) be part of the Request type? Assumed no: only body and query.
- Should the `icons.file` handler (`serveIconFile`, returns a file stream) get a response type? Assumed no.
