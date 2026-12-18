import { expect } from "@playwright/test";
import { test } from "./fixtures";

test.describe("todos quote and add button", () => {
  test("E2E-TODO-QUOTE-001: a motivational quote shows above the todos", async ({ page, create }) => {
    await create("/quotes/import", { quotes: [{ text: "Small steps every day.", author: "Anon" }] });
    await page.goto("/todos");
    await expect(page.getByTestId("todo-quote")).toBeVisible();
  });

  test("E2E-TODO-QUOTE-002: no quote leaves the page alone", async ({ page }) => {
    await page.route("**/api/quotes/random", (route) => route.fulfill({ json: {} }));
    await page.goto("/todos");
    await expect(page.getByRole("button", { name: "Add todo" })).toBeVisible();
    await expect(page.getByTestId("todo-quote")).toHaveCount(0);
  });

  test("E2E-TODO-FAB-001: the add button stays at the bottom right while scrolling", async ({ page, create }) => {
    for (let i = 1; i <= 25; i++) await create("/todos", { title: `Todo ${i}` });
    await page.goto("/todos");
    const add = page.getByRole("button", { name: "Add todo" });
    const before = await add.boundingBox();
    await page.mouse.wheel(0, 2000);
    expect(await add.boundingBox()).toEqual(before);
    await add.click();
    await expect(page.getByRole("button", { name: "Save" })).toBeVisible();
  });
});
