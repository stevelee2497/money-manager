# Categories page uses the Icon Library layout

## Problem
The Categories page shows two side-by-side cards of wide list rows (icon circle, name, type and System badges), while the Icon Library below it uses one card with a header and compact tile grids. The two sections on the same page look inconsistent.

## Goals
- Lay out the Categories section exactly like the Icon Library section.

## Non-goals
- Backend or API changes.
- Changing the category modal, delete flow or the Icon Library.

## Requirements
### Functional
- One `card` with a header: title "Categories", description, and the "Add Category" button (as in Icon Library). The page-level `h1` and header row are removed.
- Inside, Income Categories and Expense Categories are stacked sub-sections (`space-y-6`), each with an `h3` title, a count badge and an empty-state message.
- Categories render as tiles in `grid-cols-4 sm:grid-cols-6 gap-2`: icon (`w-6 h-6`, emoji `text-2xl`) above the name.
- System categories show a lock in the tile corner (title "System category"); custom categories show Edit / Delete buttons in the corner on hover (titles "Edit category" / "Delete category").
- The per-tile type and "System" badges and the coloured icon circle are removed; the section title and lock carry that information.

### Non-functional
- Frontend only; mobile-first, existing breakpoints, dark mode via the `dark` class.

## Test plan
- E2E `categories.spec.ts` updated: sections are located by their `h3` heading, edit/delete hover the tile first, and assertions on the removed badges are dropped. Seven categories journeys pass.

## Final result
Screenshot of the shipped layout (desktop, light mode):

![Categories section using the Icon Library layout](images/prd-012-categories-layout.png)
