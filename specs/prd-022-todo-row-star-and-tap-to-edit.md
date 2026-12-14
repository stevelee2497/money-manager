# Todo row: tap to edit, star to mark important

## Problem
Each todo row has an Edit button, and the Add/Edit modal has an "Important" checkbox. Both add clutter on mobile. Importance is shown as a star but cannot be changed from the list.

## Goals
- Open the Edit Todo modal by tapping or clicking the todo row.
- Show a star on every row: gray outline when not important, filled yellow when important.
- Toggle importance by tapping the star.

## Non-goals
- No change to sort order (important first, then due date, then oldest first).
- No backend or API changes.
- No change to the delete button or done toggle look. Only their behaviour becomes optimistic.
- No reopening the modal with typed values after a failed save.

## Users and stories
- As a user, I want to tap a todo to edit it, so that I don't need a separate Edit button.
- As a user, I want to tap the star to mark a todo important, so that I can do it in one tap from the list.

## Requirements
### Functional
- Remove the Edit button from `todo-row`.
- Tapping or clicking the row (outside the controls below) emits `edit`, which opens the Edit Todo modal.
- Tapping the done circle, the star or the delete icon does not open the modal (`stopPropagation`).
- The row is keyboard accessible: `tabindex="0"`, Enter and Space open the modal when the row itself has focus (no `role="button"`, since it contains buttons).
- The star is on the right, before the delete icon, on all rows, including done ones.
  - Off: gray outline star. On: filled yellow star.
  - A button of at least 32px for touch, with `aria-pressed` and a title of "Mark important" or "Remove important".
- Remove the "Important" checkbox and the `important` signal from `todo-modal`. Add and Edit no longer send `important`. A new todo starts unimportant, and saving an edit leaves `important` untouched because the PATCH is partial.
- Every todo action is optimistic: the list updates at once and the API call runs in the background. This covers the star toggle, mark done, create, edit and delete.
  - Create: the modal closes and the row is added with a temporary id (`crypto.randomUUID()`) and a "pending" look. When the POST returns, the temp id is swapped for the server id. Until then the row can't be starred, edited, deleted or completed.
  - Edit: the modal closes and the row shows the new values at once.
  - Delete: the confirm dialog stays; after confirming, the row disappears at once.
  - On any failure the list reverts (the new row is removed, or the old values are restored) and only the toast from the interceptor is shown. The modal is not reopened.
  - The optimistic state lives in a local signal of todos in `todos.component.ts`, filled from the resource. A successful action does not reload the list.
- After a change the list re-sorts, so an important open todo moves to the top.

### Non-functional
- Standalone `OnPush` components and signals. API calls go only through the `Api` service. No new dependencies.
- Check the layout at 320px and 375px.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Star on done todos | Shown and toggleable on all rows | Simplest, and the row looks the same in both states |
| Importance in modal | Removed, set only from the list | A single way to set it |
| Update behaviour | Optimistic for star, done, create, edit and delete; revert on failure | Instant feedback and a smoother UX |
| Create id | Temp client id, swapped for the server id on response; row locked until synced | No backend or API change |
| Failure handling | Revert and toast only | The simplest; the interceptor already toasts |
| Star visual | Gray outline off, filled yellow on | The state is clear without color alone |

## API and data changes
None. `PATCH /todos/:id` already accepts a partial body (`{ important }`).

## UI changes
- `pages/todos/components/todo-row.component.ts`: clickable row, star button, no Edit button.
- `pages/todos/components/todo-modal.component.ts`: no checkbox.
- `pages/todos/todos.component.*`: handle the star toggle, with the optimistic update and revert.

## Acceptance criteria
- [ ] No Edit button on any todo row.
- [ ] Clicking a row opens the Edit Todo modal with its values.
- [ ] Clicking the star, the done circle or the delete icon does not open the modal.
- [ ] The modal has no Important checkbox.
- [ ] A gray outline star shows on unimportant todos; tapping it fills it yellow and the todo moves to the top of the open list.
- [ ] Tapping a yellow star clears importance.
- [ ] If the PATCH fails, the star reverts.
- [ ] Editing a todo keeps its importance.
- [ ] Saving a new todo closes the modal and shows the row at once, with no wait for the API.
- [ ] A pending row can't be starred, edited, deleted or completed; once the POST returns it becomes a normal row.
- [ ] Saving an edit, marking done and deleting update the list at once.
- [ ] If create, edit, done or delete fails, the list returns to its previous state and an error toast is shown.

## Test plan
- Frontend (vitest): `TodoRow` renders the outline or filled star by `important`; the star click emits its output and not `edit`; a row click emits `edit`.
- E2E (`E2E-TODOS-NNN`): create a todo through the API, click the star in the UI and see it become important and move first; click the row, edit the title in the modal and save; check that no Edit button exists.
- E2E: delay or fail the API (`page.route`) to check that the row appears before the response and that a failed create or edit reverts.
- Backend: no new cases, since there is no backend change.

## Open questions
- None.

## Final result
Mobile 375px, light mode: gray outline stars, a filled yellow star on the important todo, no Edit button.

![Todo list with stars](images/prd-022-todo-list.png)
