# Icon picker: hide duplicate icons

## Problem
The icon picker (wallet and category modals) lists every icon, so icons sharing the same value (e.g. 🏠, 🏦) appear twice. Selection is matched by value, so both copies are highlighted at once.

## Goals
- Each distinct icon value appears once in the picker, so only one icon is highlighted.

## Non-goals
- Deleting or merging duplicate icons in the library or database.
- Backend changes.

## Users and stories
- As a user, I want each icon shown once in the picker, so that selecting one doesn't highlight another.

## Requirements
### Functional
- `IconPicker` keeps only the first icon per `value` (list order is preserved).
- The default selection is the first unique icon.
### Non-functional
- Frontend only, in `components/icon-picker.component.ts`.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Where to dedupe | In the picker, by `value` | Selection is by value; library page still shows all icons; no data change (Ponytail rule) |

## UI changes
Picker grid in wallet and category modals shows no repeated icons.

## Acceptance criteria
- [ ] With two icons of the same value, the picker shows one.
- [ ] Selecting an icon highlights exactly one cell.

## Test plan
- E2E `E2E-ICONS-NNN`: create two icons with the same emoji, open the wallet modal, assert the emoji appears once in the picker (not yet added).

## Open questions
- None.

## Final result
Desktop 1280x900, light mode: wallet modal with two 🏠 icons created; the picker shows it once and highlights a single icon.

![Wallet modal icon picker without duplicates](images/prd-014-icon-picker-dedupe.png)
