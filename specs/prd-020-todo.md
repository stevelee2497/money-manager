# Todo

## Problem
Users have no place in Money Chef to keep a simple checklist of things to do.

## Goals
- A new `/todos` page to add, edit, complete and delete personal todo items.

## Non-goals
- Priority levels, categories, wallet links, bulk actions, "clear completed".

## Users and stories
- As a user, I want to add a todo with a title, optional due date and notes, so that I remember what to do.
- As a user, I want to mark a todo important, so that it shows first.
- As a user, I want to tick a todo done from the list, so that I can track progress.
- As a user, I want to edit or delete a todo.

## Requirements
### Functional
- Fields: `title` (required), `notes` (optional), `dueDate` (optional, `yyyy-MM-dd`), `important` (bool, default false), `done` (bool, default false), `createdAt`.
- Open items sorted: important first, then due date ascending, items without a due date last.
- Done items sit below the open list under a "Completed (n)" divider (always visible), dimmed and struck through.
- Overdue due dates on open items are shown in red.
- UI copied from SourceBase `Pages/Todos`: round complete button, inline edit and trash icons per row, full-width "Add Todo" button, hover `transition-colors` (no keyframe animations). Add and edit use a modal; delete is from the row.
- Delete is per item, with a confirm.
- Top bar gets a Todo icon linking to `/todos` (same wiring as Habits).
### Non-functional
- Owner scoping on every query (other users' rows are 404).
- Follows backend/frontend conventions in AGENTS.md; mobile first (320/375px).

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Priority | `important` boolean | Simpler than an enum |
| Layout | One list plus collapsed Done | Keeps focus on open work |
| Precedent | Mirror Habits (PRD-018) | Same wiring: route, top bar, Api methods |

## API and data changes
- Migration `0006_todos.sql`: table `todos` (`id`, `user_id`, `title`, `notes`, `due_date`, `important`, `done`, `created_at`).
- `backend/src/features/todos/`: `listHandler`, `createHandler`, `updateHandler` (partial, includes `done` toggle), `removeHandler`; routes `GET/POST /api/todos`, `PATCH/DELETE /api/todos/:id`.
- Frontend `Api` gets one method per endpoint.

## UI changes
- `pages/todos/todos.component.{ts,html}` as a lazy route `/todos`; modal and row UI in `components/` if needed; reuse shared classes and `app-icon`.
- Top-bar Todo icon.

## Acceptance criteria
- [ ] Create, edit, toggle done, mark important and delete a todo through the UI.
- [ ] Open list ordering matches the rules above; Completed divider shows the done items.
- [ ] Overdue open items show the due date in red.
- [ ] Another user's todo returns 404.

## Test plan
- Backend (`test/features/todos/`, one file per endpoint, ids `TODOS-<ACTION>-NNN`): happy path, 401, validation 400 (empty title, bad date, nil GUID id), ownership 404.
- Frontend: tests for the sort helper in `utils/`.
- E2E (`E2E-TODO-NNN`): add, mark done, edit, delete journey.

## Open questions
- None.

## Final result
Desktop 1280x900, light mode.

![Todo list](images/prd-020-todo-list.png)

