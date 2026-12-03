# Category and wallet modals: "New icon" section

## Problem
To use a custom emoji for a category or wallet, the user must first create the icon on the icon library page, then come back and pick it. 

## Goals
- Create an emoji icon and assign it to the category (or wallet) from within its modal.

## Non-goals
- SVG or image icons in this section (emoji only).
- Deduplicating against existing icons.
- A new backend endpoint or atomic icon+category write.

## Users and stories
- As a user, I want to type an emoji in the category or wallet modal, so that it is saved as a new icon and used by the category/wallet.

## Requirements
### Functional
- The category modal and the wallet modal (add and edit) each have a "New icon" section with a single emoji text input.
- On submit, if the input is non-empty (trimmed): create an icon via `POST /icons` with `value` = emoji, `name` = category/wallet name, `group` = `General`, then save the category/wallet with `icon` = that emoji.
- If the input is empty, behaviour is unchanged (the picker selection is used).
- A filled emoji overrides the picker selection.
- If icon creation fails, the category/wallet is not saved (the failure is already toasted by the HTTP interceptor).
- An icon is created on every submit with a filled emoji, even if one with the same value exists.
### Non-functional
- No backend changes; reuse `Api.createIcon`.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Icon group | `General` | Listed in every group's picker, so it appears for categories (and wallets) |
| Linking | category `icon` = emoji value | Categories store the icon value, not an icon id |
| Edit mode | Section shown | Same flow for add and edit |
| Duplicates | Create anyway | Simplest (Ponytail rule) |
| Sequence | createIcon, then create/update category | Two calls; no new endpoint |

## API and data changes
None. Uses existing `POST /icons` (`{ value, name, group, sortOrder }`, name max 100 matches category name) and `POST/PATCH /categories`.

## UI changes
`pages/categories/components/category-modal.component.ts` and `pages/wallets/components/wallet-modal.component.ts`: below the Icon picker add a "New icon" label and `[(ngModel)]` input bound to an `emoji` signal, placeholder e.g. "e.g. 🍔". Works at 320px/375px (full-width input). The logic is duplicated in both modals (no helper until a third use).

## Acceptance criteria
- [ ] Entering an emoji and saving a new category creates a `General` icon named after the category and the category shows that emoji.
- [ ] Same when editing a category.
- [ ] Same for creating and editing a wallet.
- [ ] Leaving the field empty keeps the existing picker behaviour.
- [ ] The new icon appears in the icon library page.

## Test plan
- E2E `E2E-CATEGORIES-008` (done): create and edit a category with a new emoji.
- E2E `E2E-WALLETS-009` (done): same journey for a wallet.
- Frontend unit tests only if logic is extracted to a helper (none planned).
- No backend tests (no backend change).

## Open questions
- Emoji validation (rejecting non-emoji text) was not discussed; none is specified.

## Final result
Desktop 1280x900, light mode: Add Category modal with the "New icon" field filled with 🐶.

![Add Category modal with New icon field](images/prd-013-category-new-icon.png)
