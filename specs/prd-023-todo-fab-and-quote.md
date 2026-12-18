# Todo floating add button and quote

## Problem
The Todos page opens with a full-width "Add Todo" button that scrolls away with the list, and it has no motivational nudge like the Habits page (prd-019).

## Goals
- Replace the top "Add Todo" button with a fixed circular button at the bottom right (centred from `sm` up, 40px higher on mobile for the browser bar).
- Show a random motivational quote at the top of the Todos page.

## Non-goals
- Backend, API or migration changes (the quote endpoints from prd-019 are reused).
- A shared quote component (duplicate the markup; Ponytail rule, no abstraction until the third use).
- Refresh button or per-page quote pools.

## Users and stories
- As a user, I want the add button always reachable at the bottom right (centred from `sm` up, 40px higher on mobile for the browser bar), so that I can add a todo without scrolling.
- As a user, I want a quote on top of the Todos page, so that I feel encouraged to get things done.

## Requirements
### Functional
- A circular button, fixed at the bottom right (centred from `sm` up, 40px higher on mobile for the browser bar) of the viewport, with the "+" icon (`addPath` via `app-glyph`) and `aria-label="Add Todo"`. Click opens the todo modal as before (`form.set({ todo: null })`).
- The old full-width "Add Todo" button is removed.
- The page fetches one quote per load with `Api.randomQuote()` through `rxResource`, read with `valueOf`, and shows it above the list: small italic `"text"` and `— author` when present, centred. Hidden when there is no quote.
- The quote is always shown when one exists, including while todos load and when the list is empty.
### Non-functional
- Mobile first: check at 320px and 375px, light and dark mode.
- The list gets bottom padding so the last row is not covered by the button.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Quote markup | Duplicated from Habits | Only the second use. |
| Quote visibility | Always when a quote exists | Chosen by user. |
| Button style | `btn-primary` colours (indigo), rounded-full, shadow, `fixed` with a z-index above rows | Matches the existing look. |
| Bottom spacing | Padding on the page container | Chosen by user. |

## UI changes
- `pages/todos/todos.component.html`: remove the top button, add the quote block and the fixed circle button; add bottom padding to the container.
- `pages/todos/todos.component.ts`: add the quote `rxResource`.

## Acceptance criteria
- [ ] The add button is a circle fixed at the bottom right (centred from `sm` up, 40px higher on mobile for the browser bar) and stays in place when scrolling.
- [ ] Clicking it opens the new-todo modal.
- [ ] A quote shows above the list; with no quotes, nothing is rendered and no error toast appears.
- [ ] The last todo row is not hidden behind the button.
- [ ] Layout is fine at 320px and 375px, light and dark.

## Test plan
- E2E `e2e/tests/todos-quote.spec.ts` (`E2E-TODO-QUOTE-001`): import a quote via the `create` fixture, open Todos, assert the quote text is visible. Quotes are shared, so assert only on the data the test created.
- E2E (`E2E-TODO-FAB-001`): click the "Add Todo" button, create a todo, assert it appears. Update existing Todos specs that click the old top button if the role/name changed.
- No backend tests (no backend changes).

## Open questions
- None.

## Final result
Mobile 375x800, light mode.

![Todos page with quote and floating add button](images/prd-023-todos-mobile.png)
