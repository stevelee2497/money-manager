import { expect, test as base } from "@playwright/test";
import { AUTH0_ORIGIN } from "../auth";
import { test } from "./fixtures";

base.describe("auth shell (anonymous)", () => {
  base("E2E-AUTH-001: Sign in on the landing page goes to the Auth0 login", async ({ page }) => {
    await page.route(`${AUTH0_ORIGIN}/**`, (route) => route.fulfill({ contentType: "text/html", body: "Auth0 login" }));
    await page.goto("/");
    const authorize = page.waitForRequest((request) => request.url().startsWith(`${AUTH0_ORIGIN}/authorize`));
    await page.getByRole("button", { name: "Sign in" }).click();
    expect((await authorize).url()).toContain("client_id=");
  });
});

test.describe("auth shell", () => {
  test("E2E-AUTH-002: a seeded user sees the app shell without an Auth0 redirect", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Wallets" })).toBeVisible();
    await expect(page.getByText("E2E User")).toBeVisible();
    expect(new URL(page.url()).origin).toBe("http://localhost:5173");
  });

  test("E2E-AUTH-003: Categories opens from the user menu and Wallets from the top bar", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Total Balance")).toBeVisible();
    await expect(page.getByRole("link", { name: "Categories" })).toHaveCount(0);
    await page.getByRole("button", { name: "E2E User" }).click();
    await page.getByRole("link", { name: "Categories" }).click();
    await expect(page.getByRole("heading", { name: "Categories" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Categories" })).toHaveCount(0);
    await page.getByRole("link", { name: "Wallets" }).click();
    await expect(page.getByText("Total Balance")).toBeVisible();
  });

  test("E2E-AUTH-004: the dark mode toggle flips the theme and survives a reload", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    const wasDark = await html.evaluate((el) => el.classList.contains("dark"));
    await page.getByRole("button", { name: "Toggle dark mode" }).click();
    await expect(html).toHaveClass(wasDark ? /^(?!.*\bdark\b)/ : /\bdark\b/);
    await page.reload();
    await expect(html).toHaveClass(wasDark ? /^(?!.*\bdark\b)/ : /\bdark\b/);
  });

  test("E2E-AUTH-005: a failing API call shows its error message", async ({ page }) => {
    await page.route("**/api/wallets", (route) => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ traceId: "trace-1", code: "INTERNAL ERROR", message: "An unexpected error occurred." }) }));
    await page.goto("/");
    await expect(page.getByRole("main").getByText("An unexpected error occurred.")).toBeVisible();
  });
});
