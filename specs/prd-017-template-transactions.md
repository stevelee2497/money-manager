# Template transactions

Supersedes [prd-016](prd-016-suggested-transactions.md).

## Problem
Auto-computed suggestions only surface transactions repeated at least twice, and the user cannot choose or remove them. Users want to pick which transactions are one-tap templates.

## Goals
- Let the user save a transaction as a template from the Edit Transaction modal.
- Show the saved templates as chips in the Add Transaction modal, each with a delete button.

## Non-goals
- Get-detail and update endpoints for templates.
- A persistent link or flag between a template and a transaction.
- De-duplicating templates.
- Keeping auto-computed suggestions.
- Confirm dialog on template delete.

## Users and stories
- As a user, I want to save a transaction as a template, so that I can reuse it with one tap.
- As a user, I want to delete a template, so that I can remove ones I no longer need.

## Requirements
### Functional
- Edit modal has a "Save as template" button next to Delete. It creates a template from the current form values (including unsaved edits). It does not save the transaction or close the modal. On success it shows an inline "Template saved" message (the toast service is error-only).
- A template stores `walletId`, `categoryId`, `amount`, `type` and `note`. It is a one-shot copy with no link to the transaction; deleting either leaves the other untouched. Creating the same template twice is allowed.
- Add modal shows all the user's templates, newest first, with no cap. The chips wrap on mobile. The section is hidden when there are none, while loading, or on error, and it never shows in Edit mode.
- A chip shows the category icon, category name, note (italic, if any), wallet name and the compact amount (green Income, red Expense).
- Tapping a chip sets amount, type, category, note and wallet. The date is left unchanged. A template whose category or wallet is not in the modal inputs is skipped.
- Each chip has a small "×" button (`aria-label="Delete template"`) that deletes immediately and reloads the list.
- Deleting a wallet or a category deletes its templates (FK `ON DELETE CASCADE`). `wallets.delete.ts` and `categories.delete.ts` are unchanged, and the "category in use" check still counts only transactions.
- The auto-suggestions feature is removed: `GET /api/transactions/suggestions`, `suggestHandler`, its test, and `Api.getSuggestions`.
### Non-functional
- Owner-scoped by `user_id` like every other query; a template that isn't yours is a 404.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Mark as template | One-shot copy via POST | A persistent flag needs joins and sync, and conflicts with create/delete-only scope |
| Auto-suggestions | Removed entirely | Templates replace the feature |
| Tap behaviour | Fill everything except date | Templates store a wallet, so it is applied |
| Wallet/category deletion | FK cascade | No dangling chips and no changes to other handlers |
| List | Newest first, uncapped | Simple; chips wrap |
| Delete UX | No confirm | Templates are cheap to recreate |

## API and data changes
Migration `backend/migrations/0003_template_transactions.sql`: table `template_transactions` (`id`, `user_id`, `wallet_id` NOT NULL REFERENCES wallets(id) ON DELETE CASCADE, `category_id` NOT NULL REFERENCES categories(id) ON DELETE CASCADE, `amount` REAL, `type`, `note`, `created_at`) and an index on `user_id`. Follow the column and type conventions of `transactions` in `0001_init.sql`.

Feature folder `backend/src/features/template-transactions/` with `index.ts` and one handler per file, mounted in `src/index.ts`:
- `GET /api/template-transactions` (`listHandler`): all of the user's templates, newest first. Returns `[{ id, walletId, categoryId, amount, type, note? }]`.
- `POST /api/template-transactions` (`createHandler`): body `{ walletId, categoryId, amount, type, note? }`, validated like creating a transaction (amount > 0; a wallet or category that isn't the user's is a 400 field error, as in `POST /transactions`). Returns 200 with the new `id`.
- `DELETE /api/template-transactions/:id` (`deleteHandler`): 404 if missing or not owned.

Remove `transactions.suggest.ts`, its route in `features/transactions/index.ts`, and its test.

## UI changes
- `transaction-modal.component.ts`: replace the suggestions resource with a templates `rxResource` (Add mode only, via a new `Api.getTemplateTransactions`). Add the chip "×" delete button, the wallet name on the chip, and the "Save as template" button in Edit mode. Tapping a chip also sets the wallet.
- `lib/api.service.ts` and `lib/types.ts`: add `getTemplateTransactions`, `createTemplateTransaction` and `deleteTemplateTransaction`, and remove `getSuggestions` and its type.
- Check layouts at 320px and 375px.

## Acceptance criteria
- [ ] Edit modal "Save as template" creates a template; the transaction is unchanged and the modal stays open.
- [ ] Add modal lists templates newest first and hides the section when there are none or in Edit mode.
- [ ] Tapping a chip fills amount, type, category, note and wallet; the date stays.
- [ ] The chip "×" deletes the template and the chip disappears.
- [ ] Deleting a wallet or category removes its templates.
- [ ] The suggestions endpoint, handler, test and `Api` method are gone.

## Test plan
- Backend (`test/features/template-transactions/`, ids `TEMPLATE-TRANSACTIONS-<ACTION>-NNN`, one file per endpoint):
  - list: happy path with newest-first order, 401, only own data.
  - create: happy path, 401, validation 400 (amount <= 0, missing wallet), foreign wallet or category 400.
  - delete: happy path, 401, other user's template 404, nil GUID 400.
  - cascade: deleting a wallet removes its templates.
- Remove `transaction-suggestions.test.ts`.
- Frontend: update any unit tests that referenced suggestions.
- E2E (`E2E-TRANSACTIONS-NNN`): replace the suggestion journey. Open Edit, save as template, open Add, tap the chip and assert the fields are filled, then delete the chip and assert it is gone.

## Open questions
- None.

## Final result
1280x900, light mode.

![Add Transaction modal with template chips and delete buttons](images/prd-017-templates.png)
