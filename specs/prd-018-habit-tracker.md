# Habit tracker

## Problem
Users have no place in the app to track daily habits. They want a quick, tap-to-log view of what they did today.

## Goals
- A new Habits page showing each habit as a rectangular card.
- One tap on a card logs the habit and increments today's number.
- Each card visualises today's count as a row of small squares.

## Non-goals
- Undo of a single log (no decrement, no removing a square).
- Showing history, streaks or past days.
- Reminders, goals or targets.
- A cap on the count.

## Users and stories
- As a user, I want to tap a habit card, so that I log it with one action.
- As a user, I want to see today's count and squares, so that I see my progress at a glance.
- As a user, I want to add a habit with a name and icon, so that I can track new things.
- As a user, I want to edit or delete a habit, so that I can fix mistakes.

## Requirements
### Functional
- Habits page lists habit cards plus one "Add habit" card of the same size as the others.
- Habit card: icon centred, today's number, a row of small squares (one per log today) below, and the name as a small label.
- Tapping a card creates a log for today and increases the number.
- Counts show the current day only. Older logs are kept but not shown.
- "Today" is the client's local date (`yyyy-MM-dd`), sent by the client when listing and logging.
- Squares wrap onto extra rows as the count grows; no cap.
- Add habit modal: name (required) and icon, typed as a single large centred emoji input (no icon picker, no icon library).
- A small pencil icon on each card opens an edit/delete modal. It shows on hover on desktop and always on mobile. Deleting a habit deletes its logs.
- The pencil click must not log the habit.
- Top bar gets a third icon linking to `/habits` (Wallets stays home).

### Non-functional
- Habits and logs persist per user in D1, owner-scoped (other users' rows are 404).
- Follow the existing backend and frontend conventions in `CLAUDE.md`.
- Mobile first; check at 320px and 375px.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Persistence | Backend D1, per user | Consistent with the app and syncs across devices |
| Definition of today | Client local date | Avoids UTC day mismatch for the user |
| Undo | None; edit/delete habit only | Keep v1 minimal |
| Card name | Small label on the card | Icon alone is ambiguous |
| Edit access | Pencil icon, hover on desktop, always on mobile | Hover does not exist on touch |
| Navigation | Third top-bar icon to `/habits` | Matches the existing top-bar pattern |

## API and data changes
- New migration `0004_habits.sql` with `habits` (id, user_id, name, icon, created_at) and `habit_logs` (id, habit_id, user_id, log_date `yyyy-MM-dd`, created_at).
- `backend/src/features/habits/`, one handler per file, mounted under `/api/habits`:
  - `GET /habits?date=yyyy-MM-dd` returns habits with `todayCount` for that date.
  - `POST /habits` creates a habit (name, icon).
  - `PUT /habits/:id` updates name and icon (null-coalescing partial update).
  - `DELETE /habits/:id` deletes the habit and its logs in one `DB.batch`.
  - `POST /habits/:id/logs` body `{ date }` adds a log and returns the updated habit with its count.
- All queries filter by `user_id`; the nil GUID in an id is a 400.

## UI changes
- New lazy route `/habits` with `pages/habits/habits.component.{ts,html}`; page-only UI in `components/` (habit card, habit modal).
- Responsive card grid; every card, including "Add habit", has the same size.
- `Api` service gets one method per endpoint; data is read with `rxResource` and refreshed with `.reload()`.
- Icons are plain emoji text; `<app-icon>` is not used.

## Acceptance criteria
- [ ] The Habits icon in the top bar opens `/habits`.
- [ ] The add card is the same size as the habit cards and opens the add modal.
- [ ] A new habit shows count 0 and no squares.
- [ ] Tapping a card increments the number and adds one square.
- [ ] Only today's logs count; logs from other dates are not shown.
- [ ] The pencil icon opens edit/delete without logging.
- [ ] Deleting a habit removes it and its logs.
- [ ] Layout works at 320px and 375px.

## Test plan
- Backend, one file per endpoint under `test/features/habits/` with `HABITS-<ACTION>-NNN` names:
  - Happy path for list, create, update, delete and log.
  - 401 on every endpoint.
  - Validation 400 (empty name, bad date, nil GUID).
  - Ownership 404 (another user's habit).
  - Count only includes the requested date.
  - Delete removes the logs.
- Frontend: Vitest for any pure helper (e.g. square count) and the card component.
- E2E (`E2E-HABITS-NNN`): add a habit, tap it twice and see the number 2 and two squares, edit it, delete it.

## Open questions
- None.

## Final result
Desktop 1280x900 and mobile 375x800, light mode.

![Habits page on desktop](images/prd-018-habits.png)

![Habits page on mobile](images/prd-018-habits-mobile.png)

![Add habit modal with a large emoji input](images/prd-018-habit-modal.png)

Missed-day red dots and green/red card tint (desktop 1280x500, light mode):

![Habit cards with red dots per missed day and green or red tint](images/prd-018-habit-streak-tint.png)
