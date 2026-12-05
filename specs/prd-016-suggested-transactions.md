# Suggested transactions in the Add Transaction modal

## Problem
Users re-enter the same transactions (e.g. a daily coffee) by hand every time in the Add Transaction modal.

## Goals
- Show the 3 most common past transactions as one-tap suggestions below the Wallet field.

## Non-goals
- Suggestions in Edit mode.
- Filtering by wallet or by the selected Type.
- One-tap creation (the user still presses Save).
- Suggesting transfer legs.

## Users and stories
- As a user, I want my most repeated transactions offered in the modal, so that I can fill the form with one tap.

## Requirements
### Functional
- Suggestions are the top 3 groups of (category + note + amount) over all the user's wallets and both types.
- Only groups with `COUNT(*) >= 2` qualify. Ranked by count desc, ties by latest date desc.
- Transfers (`is_transfer = 1`) and rows without a category are excluded.
- Final tiebreaker: highest `id` of the group (`MAX(id)`) desc, so the order is deterministic.
- Notes group case-sensitively; a null note is its own group. Amounts (`REAL`) group on exact equality.
- A suggestion whose `categoryId` is not in the frontend `categories` input is skipped (fewer than 3 chips is fine).
- Tapping a suggestion sets amount, category, note and type (derived from the category). Date and wallet are left unchanged.
- The section shows only in Add mode and is hidden when there are no suggestions.
- The suggestions are reloaded each time the modal opens in Add mode, so a just-saved transaction counts. The section stays hidden while loading or on error (the interceptor already toasts).
### Non-functional
- Owner-scoped by `user_id` like every other query. `ix_transactions_user_id` already covers the lookup; no new index.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Data source | New backend endpoint | Covers the full history, not just the loaded page |
| Scope | All wallets, both types, no params | Habits are wallet-independent; fetched once |
| Threshold | At least 2 occurrences | A single occurrence isn't "common" |
| Tap behaviour | Fill the form only | Avoids accidental creation |
| Category details | Resolved on the frontend from the `categories` input | Endpoint needs no join |

## API and data changes
`GET /api/transactions/suggestions` (no params, no migration), handler `suggestHandler` in `features/transactions/transactions.suggest.ts`.
Register the route before any `/transactions/:id` route, otherwise `suggestions` is parsed as an id and returns 400.
Response: `[{ categoryId, note?, amount, count }]` (camelCase, null note omitted), at most 3 items.

## UI changes
- [transaction-modal.component.ts](../frontend/src/pages/wallets/components/transaction-modal.component.ts): a chip list between the Wallet field and the actions. Each chip shows the category icon (`<app-icon>`), category name, note (italic, if any) and the amount (green for Income, red for Expense; amounts from 1,000,000 show as `50M`, one decimal at most, otherwise `formatAmount`).
- Loaded with `rxResource` via a new `Api` method. Chips wrap on mobile (check 320px and 375px).

## Acceptance criteria
- [ ] Add modal shows up to 3 chips below Wallet when repeated combos exist.
- [ ] Tapping a chip fills amount, category, note and type; date and wallet stay.
- [ ] No section in Edit mode or when there are no qualifying combos.
- [ ] Transfers and single-occurrence combos never appear.

## Test plan
- Backend (`test/features/transactions/transactions.suggest.test.ts`, ids `TRANSACTIONS-SUGGEST-NNN`): happy path ranking, limit 3, threshold of 2, transfers excluded, null note is its own group, notes are case-sensitive, tie order, 401, only own data (another user's rows never appear).
- E2E (`e2e/tests/`, `E2E-TRANSACTIONS-NNN`): create repeated transactions via the `create` fixture, open Add, tap a chip, assert the fields are filled; open Edit and assert no chips.

## Open questions
- None.

## Final result
1280x900, light mode.

![Add Transaction modal with three suggestion chips](images/prd-016-suggestions.png)
