import { expect } from "@playwright/test";
import { test } from "./fixtures";

test.describe("habits quote", () => {
  // Quotes are shared by every test, so the quote shown is any imported one, not necessarily this test's.
  test("E2E-QUOTE-001: a motivational quote shows above the habit cards", async ({ page, create }) => {
    await create("/quotes/import", { quotes: [{ text: "Small steps every day.", author: "Anon" }] });
    await page.goto("/habits");
    await expect(page.getByTestId("habit-quote")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add habit" })).toBeVisible();
  });

  test("E2E-QUOTE-002: no quote leaves the habit cards alone", async ({ page }) => {
    await page.route("**/api/quotes/random", (route) => route.fulfill({ json: {} }));
    await page.goto("/habits");
    await expect(page.getByRole("button", { name: "Add habit" })).toBeVisible();
    await expect(page.getByTestId("habit-quote")).toHaveCount(0);
  });
});
