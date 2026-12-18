# Habit drag-and-drop reorder

## Problem
Habits are always listed by creation date. Users cannot put the habits they care about first.

## Goals
- Let the user drag habit cards into the order they want.
- Persist the order per user and show it on every load and device.

## Non-goals
- Reordering other lists (wallets, categories, todos).
- A drag handle or a separate "Reorder" mode.
- Adding a drag-and-drop dependency (`@angular/cdk`).

## Users and stories
- As a user, I want to long-press a habit card and drag it to a new place, so that habits appear in my preferred order.

## Requirements
### Functional
- Long-pressing a habit card starts a drag (touch and mouse). A plain tap still logs the habit.
- Dropping a card on another position reorders the grid immediately (optimistic) and saves the order.
- New habits are added at the end of the order.
- Existing habits keep their current (creation) order after the migration.
- If saving fails, the list is reloaded to restore the server order (the interceptor already toasts the error).
### Non-functional
- Pointer events only, no new dependency.
- Works at 320px and 375px widths; the `Add habit` tile is not draggable and stays last.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Drag trigger | Long-press on the card | No extra UI; does not clash with tap-to-log |
| Implementation | Pointer events, no library | Ponytail rule: no new dependency |
| Storage | `sort_order INTEGER NOT NULL DEFAULT 0` on `habits` | Simplest persistent order |
| Save API | `PUT /habits/order` with all ids, one `DB.batch` | Atomic, one request per drop |
| Validation | Strict: `ids` must be exactly the user's habits | Prevents partial or inconsistent orders |

## API and data changes
- Migration `0007_habit_sort_order.sql`: add `sort_order`, backfill from `created_at, id` order per user.
- `GET /habits`: `ORDER BY sort_order, created_at, id`.
- `POST /habits`: `sort_order = MAX(sort_order)+1` for the user (0 if none).
- `PUT /habits/order`, body `{ "ids": ["<habitId>", ...] }`:
  - 200 with no body of interest on success; rewrites `sort_order` to each id's index in one `DB.batch`.
  - 400 if `ids` is not exactly the set of the user's habits (missing, duplicate, or nil GUID).
  - 404 if any id is not the user's habit.
  - 401 without a token.
- Handler `reorderHandler` in `features/habits/habits.reorder.ts`, registered in `habits/index.ts`; `Api.reorderHabits(ids)` added to `lib/api.service.ts`.

## UI changes
- `habits.component` keeps the `habits()` order locally, updates it on drop, then calls `Api.reorderHabits`; on error it calls `.reload()`.
- `habit-card` supports long-press drag via pointer events; the dragged card is visually lifted and the grid shows the drop position.
- Mobile: touch scrolling is not blocked except during an active drag.

## Acceptance criteria
- [ ] Long-press then drag moves a card; the new order survives a page reload.
- [ ] Tap still logs a habit and does not start a drag.
- [ ] New habits appear last.
- [ ] Migration preserves existing order.
- [ ] Failed save restores the server order.

## Test plan
- Backend (`test/features/habits/reorder-habits.test.ts`, ids `HABITS-REORDER-NNN`): happy path (order reflected by `GET /habits`), 401, 400 (missing id, duplicate id, nil GUID), 404 (another user's habit). Add a case to `create-habit` that a new habit is listed last.
- Frontend: unit test for any pure reorder helper (move item from index to index).
- E2E (`e2e/tests/habits.spec.ts`, `E2E-HABITS-NNN`): create three habits via the `create` fixture, long-press drag one to a new position, reload, assert order.

## Open questions
- None.

## Final result
Desktop 1280x900, light mode: "Water" mid-drag, dropped after "Read".

![Habit reorder by drag](images/prd-024-habit-reorder.png)
