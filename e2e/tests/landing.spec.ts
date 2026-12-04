import { expect, test as base } from "@playwright/test";
import { AUTH0_ORIGIN } from "../auth";
import { test } from "./fixtures";

base.describe("landing page (anonymous)", () => {
  base.beforeEach(({ page }) => page.route(`${AUTH0_ORIGIN}/**`, (route) => route.fulfill({ contentType: "text/html", body: "Auth0 login" })));

  base("E2E-LANDING-001: a visitor sees what the app offers", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Features" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Transfers" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "See it in action" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Add Wallet dialog" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Wallets" })).toHaveCount(0);
  });

  base("E2E-LANDING-002: another URL sends a visitor to the landing page", async ({ page }) => {
    await page.goto("/categories");
    await expect(page.getByRole("heading", { name: "Features" })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/");
  });

  base("E2E-LANDING-003: Get started goes to the Auth0 login", async ({ page }) => {
    await page.goto("/");
    const authorize = page.waitForRequest((request) => request.url().startsWith(`${AUTH0_ORIGIN}/authorize`));
    await page.getByRole("button", { name: "Get started" }).first().click();
    expect((await authorize).url()).toContain("client_id=");
  });
});

test.describe("landing page (signed in)", () => {
  test("E2E-LANDING-004: a signed-in user sees the wallets, not the landing page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Total Balance")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Features" })).toHaveCount(0);
  });
});
