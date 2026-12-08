import { expect } from "@playwright/test";
import { test } from "./fixtures";

test("shot", async ({ page, create }) => {
  await create("/habits", { name: "Drink water", icon: "💧" });
  await create("/habits", { name: "Stretch", icon: "🧘" });
  await page.route("**/api/quotes/random", (route) => route.fulfill({ json: { id: "1", text: "Small steps every day lead to big change.", author: "Anon" } }));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/habits");
  await expect(page.getByTestId("habit-quote")).toBeVisible();
  await expect(page.locator("app-habit-card").first()).toBeVisible();
  await page.screenshot({ path: "../specs/images/prd-019-quote.png", fullPage: true });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/habits");
  await expect(page.getByTestId("habit-quote")).toBeVisible();
  await page.screenshot({ path: "../specs/images/prd-019-quote-mobile.png", fullPage: true });
});
