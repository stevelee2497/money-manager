# Landing page

## Problem
Anonymous visitors are redirected straight to the Auth0 login. They never see what the project is or what it does.

## Goals
- Show a landing page at `/` to anonymous visitors, describing the project and its features.
- Keep `/` showing the Wallets page for signed-in users.

## Non-goals
- No backend or data changes.
- No separate sign-up flow (Auth0 hosted login handles sign-up).
- No marketing pages other than `/`.

## Users and stories
- As a visitor, I want to see what the app offers, so that I can decide to sign in.
- As a signed-in user, I want `/` to open my wallets, so that nothing changes for me.

## Requirements
### Functional
- Anonymous at `/`: show the landing page.
- Signed in at `/`: show `WalletsComponent`.
- Anonymous at any other route (e.g. `/categories`): redirect to `/`.
- "Sign in" and "Get started" both call `loginWithRedirect` with `appState.target = "/"`.
- Landing content: hero, features grid (wallets, transactions, categories and icons, transfers, dark mode, mobile-friendly), bottom CTA. Copy and layout are written by the implementer.
### Non-functional
- Spinner until Auth0 has resolved, so signed-in users never see a landing flash.
- Mobile first (320px and 375px), Tailwind classes from `styles.css`, dark mode supported, icons via `<app-icon>`.

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|
| Non-root anonymous URLs | Redirect to `/` | Visitors always land on the landing page first |
| Header | Own header: app name, theme toggle, Sign in; no app top bar | Top bar (Wallets/Categories) is meaningless when signed out |
| CTAs | Both call `loginWithRedirect` | Auth0 handles sign-up and sign-in |
| Routing | `/` swaps landing vs wallets by auth state in `AppComponent` or a small wrapper | Keeps one route, fewer files |

## UI changes
- New lazy page `frontend/src/pages/landing/landing.component.{ts,html}` (OnPush, standalone, `host: { class: "contents" }`).
- `AppComponent`: stop auto-redirecting to Auth0; render landing layout (no top bar) when anonymous at `/`, app shell when signed in, redirect other anonymous routes to `/`.
- "See it in action" section with six app screenshots (`frontend/public/landing/*.png`): wallets left column, wallets right column (transactions), wallet modal, transaction modal, categories, icon library.

## Acceptance criteria
- [ ] Anonymous `/` shows the landing page with project info and features.
- [ ] Signed-in `/` shows wallets, with no landing flash.
- [ ] Anonymous `/categories` ends at `/` showing the landing page.
- [ ] Sign in / Get started start the Auth0 login and return to `/`.
- [ ] Landing page works at 320px and 375px, in light and dark mode.

## Test plan
- E2E `E2E-LANDING-001`: anonymous visitor sees landing content (anonymous page; Auth0 requests stubbed).
- E2E `E2E-LANDING-002`: anonymous `/categories` redirects to `/`.
- E2E `E2E-LANDING-003`: "Get started" starts the Auth0 login (`E2E-AUTH-001` covers "Sign in").
- E2E `E2E-LANDING-004`: signed-in `/` shows the wallets page, not the landing page.
- No backend tests (no backend changes).

## Open questions
- None.

## Final result
Anonymous `/`, light mode: desktop 1280x900, then mobile 375x800.

![Landing page, desktop](images/prd-015-landing-desktop.png)

![Landing page, mobile](images/prd-015-landing-mobile.png)
