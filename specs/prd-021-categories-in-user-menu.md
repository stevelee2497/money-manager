# Categories in the user menu

## Problem
The top bar nav holds four icons (Wallets, Categories, Habits, Todo). Categories is a settings-like page, rarely used, and crowds the bar on small screens.

## Goals
- Move the Categories link from the top bar nav into the user dropdown.

## Non-goals
- No change to the `/categories` route or page content (including the icon library section).
- No new pages.

## Users and stories
- As a user, I want Categories under my user menu, so that the top bar keeps only the everyday pages.

## Requirements
### Functional
- Remove the Categories icon from the top bar nav; Wallets, Habits and Todo stay.
- Add a "Categories" item with the tag icon to the user dropdown, above "Sign Out", separated by a divider.
- Clicking it navigates to `/categories` and closes the dropdown.
- The item is highlighted indigo when the current route is `/categories`.
### Non-functional
- Same dropdown styling as the existing items; dark mode supported; works at 320px and 375px.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Route | Unchanged `/categories` | Only the entry point moves |
| Active state | Indigo highlight via `routerLinkActive` | Matches the nav links |

## UI changes
`frontend/src/components/top-bar.component.ts`: drop the Categories nav link; add a `routerLink` dropdown item (tag icon, "Categories") plus a divider before "Sign Out".

## Acceptance criteria
- [ ] The top bar nav has no Categories icon.
- [ ] The user dropdown shows "Categories" above a divider and "Sign Out".
- [ ] Clicking "Categories" opens `/categories` and closes the dropdown.
- [ ] The item is highlighted on `/categories`.

## Test plan
- E2E: update journeys that click the top-bar Categories link to open the user dropdown first, then click "Categories". Add a journey `E2E-NAV-001` that opens the dropdown, navigates to Categories and checks the dropdown closes.
- No backend changes.

## Open questions
- None.

## Final result
Desktop 1280x900, light mode.

![User menu with Categories](images/prd-021-user-menu.png)
