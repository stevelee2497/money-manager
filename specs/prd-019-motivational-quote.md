# Motivational quote on Habits page

## Problem
The Habits page is only cards and an "Add habit" button. Users get no motivational nudge when they open it.

## Goals
- Show one random motivational quote above the habit cards.
- Let quotes be bulk imported through the API.

## Non-goals
- Third-party quote APIs (DummyJSON, ZenQuotes, etc.).
- Refresh button, quote of the day, favourites, per-user quotes.
- Admin UI or import UI.

## Users and stories
- As a user, I want a motivational quote at the top of Habits, so that I feel encouraged to log my habits.
- As a user (any signed-in user), I want to bulk import quotes, so that the pool grows without a deploy.

## Requirements
### Functional
- `GET /api/quotes/random` returns one random quote, or `{}` when the table is empty.
- `POST /api/quotes/import` appends a list of quotes and skips ones whose text already exists.
- The Habits page fetches one quote per page load and shows it above the cards. The section is hidden when there is no quote.
### Non-functional
- Quotes are global (not owner-scoped), so there is no `user_id` column. Both endpoints still require auth.
- Mobile first: check at 320px and 375px.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Source | Own `quotes` table | Free APIs have rate limits, CORS gaps or uncurated content. |
| Import | Authenticated `POST /api/quotes/import` | Chosen by user. |
| Import auth | Any authenticated user | Chosen by user. Known risk: any user can add quotes everyone sees. |
| Duplicates | Skipped by unique text | Keeps repeated imports harmless. |
| Display | Once per load, no refresh button, hidden when empty | Chosen by user. `{}` with 200 instead of 404, because the interceptor toasts every failed request. |

## API and data changes
- Migration `0005_quotes.sql`: `quotes(id TEXT PRIMARY KEY, text TEXT NOT NULL UNIQUE, author TEXT)`.
- `GET /api/quotes/random` → `{ id, text, author? }` (camelCase, nulls omitted) or `{}`. SQL: `ORDER BY RANDOM() LIMIT 1`.
- `POST /api/quotes/import` body `{ quotes: [{ text, author? }] }` (strings trimmed, `text` required and non-empty, `quotes` non-empty). Inserts with `INSERT OR IGNORE` in one `DB.batch`. Response is `{ imported }`, the number actually inserted.
- Handlers in `features/quotes/quotes.random.ts` (`randomHandler`) and `quotes.import.ts` (`importHandler`), registered in `index.ts`.
- The import batch size must stay within the D1 batch limits. The list is large, so the endpoint splits the batch if needed.
- Frontend: add `Api.randomQuote()` and `Api.importQuotes()`. Add the `Quote` type to `lib/types.ts`.

## UI changes
- `pages/habits/habits.component.ts` loads the quote with `rxResource`, read through `valueOf`.
- Add a small italic line `"text"` with `— author` (when present) above the habit cards, centred, using the existing gray neutrals and dark mode. Hidden when there is no quote.

## Acceptance criteria
- [ ] Opening Habits shows a random quote above the cards; reloading may show a different one.
- [ ] With no quotes, no quote section is rendered and no error toast appears.
- [ ] Importing a list adds new quotes and skips duplicates, and returns the imported count.
- [ ] Layout is fine at 320px and 375px, in light and dark mode.

## Test plan
- Backend `test/features/quotes/quotes.random.test.ts` (ids `QUOTES-RANDOM-001..`): 401; empty → `{}`; returns one of the imported quotes; author omitted when null.
- Backend `test/features/quotes/quotes.import.test.ts` (ids `QUOTES-IMPORT-001..`): 401; validation 400 (empty list, blank text); happy path with count; duplicate text skipped. No ownership 404, because quotes are global.
- E2E `e2e/tests/habits-quote.spec.ts` (`E2E-QUOTE-001`): import a quote via the `create` fixture/API, open Habits, assert the quote text is visible. A second test (`E2E-QUOTE-002`) with no quotes asserts the habit cards still render. Quotes are shared, so assert only on the data the test created.

## Open questions
- The quote list is still to be provided by the user. How large is it (batch splitting)?
- Maximum length of `text` and `author`? Not decided, so not enforced.

## Final result
Desktop 1280x900 (light) and mobile 375x800; migration 0005 also seeds 333 original quotes without authors.

![Habits page with quote](images/prd-019-quote.png)

![Habits page with quote on mobile](images/prd-019-quote-mobile.png)
