import { expect, test as base, type APIRequestContext, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { environment } from "../../frontend/src/environments/environment.development";
import { AUTH0_ORIGIN, sessionFor } from "../auth";

type Fixtures = {
  user: string;
  /** Creates data through the API as `user` and returns the new id; used to arrange everything that is not the subject of the test. */
  create: (path: string, body: object) => Promise<string>;
};

/** Makes every page of `context` start signed in as `sub`. Returns the requests that reached the real Auth0 tenant (blocked). */
export const signIn = async (context: BrowserContext, sub: string) => {
  const session = sessionFor(sub);
  const auth0Requests: string[] = [];
  await context.route(`${AUTH0_ORIGIN}/**`, (route) => {
    auth0Requests.push(route.request().url());
    return route.abort();
  });
  await context.addCookies([{ ...session.cookie, url: "http://localhost:5173" }]);
  await context.addInitScript((entries) => Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value))), session.storage);
  return auth0Requests;
};

/** The API call a signed-in browser would make, minted with the same keys as the session. */
export const apiFor = (request: APIRequestContext, sub: string) => async (path: string, body: object) => {
  const response = await request.post(`${environment.apiUrl}/api${path}`, { data: body, headers: { Authorization: `Bearer ${sessionFor(sub).accessToken}` } });
  expect(response.ok(), await response.text()).toBe(true);
  return ((await response.json()) as { id: string }).id;
};

/**
 * `page` starts signed in as a brand-new user (unique Auth0 sub), so tests never share data.
 * Any request that reaches the real Auth0 tenant is blocked and fails the test.
 */
export const test = base.extend<Fixtures>({
  user: async ({}, use) => use(`auth0|${crypto.randomUUID()}`),
  create: async ({ request, user }, use) => use(apiFor(request, user)),
  page: async ({ page, context, user }, use) => {
    const auth0Requests = await signIn(context, user);
    await use(page);
    expect(auth0Requests).toEqual([]);
  },
});

export { expect };

/** A wallet tile on the Wallets page (the pie chart legend repeats the name, so text alone is ambiguous). */
export const walletCard = (page: Page, name: string) => page.locator("div.cursor-pointer").filter({ has: page.getByText(name, { exact: true }) });

/** Opens a select-input inside `modal` by its field label and picks an option. */
export const choose = async (modal: Locator, label: string, option: string) => {
  const select = modal.locator("label", { hasText: label }).locator("xpath=following-sibling::app-select-input");
  await select.getByRole("button").first().click();
  await select.getByRole("button", { name: option }).last().click();
};
