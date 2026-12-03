import { expect, type Locator, type Page } from "@playwright/test";
import { choose, test } from "./fixtures";

const modal = (page: Page) => page.locator("app-modal");
const section = (page: Page, title: string) => page.locator("section div.space-y-6 > div", { has: page.getByRole("heading", { name: title }) });
const categoryRow = (page: Page, name: string, scope: Page | Locator = page) => scope.locator("div.rounded-lg").filter({ has: page.getByText(name, { exact: true }) });

test.describe("categories", () => {
  test("E2E-CATEGORIES-001: create an expense category", async ({ page }) => {
    await page.goto("/categories");
    await page.getByRole("button", { name: "Add Category" }).click();
    await modal(page).getByPlaceholder("Category name").fill("Pet Care");
    await modal(page).getByTitle("Cafe").click();
    await modal(page).getByRole("button", { name: "Save" }).click();
    const created = categoryRow(page, "Pet Care", section(page, "Expense Categories"));
    await expect(created).toContainText("☕");
  });

  test("E2E-CATEGORIES-002: create an income category", async ({ page }) => {
    await page.goto("/categories");
    await page.getByRole("button", { name: "Add Category" }).click();
    await modal(page).getByPlaceholder("Category name").fill("Side Gig");
    await choose(modal(page), "Type", "Income");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(categoryRow(page, "Side Gig", section(page, "Income Categories"))).toBeVisible();
    await expect(categoryRow(page, "Side Gig", section(page, "Expense Categories"))).toHaveCount(0);
  });

  test("E2E-CATEGORIES-003: a category needs a name", async ({ page }) => {
    await page.goto("/categories");
    await page.getByRole("button", { name: "Add Category" }).click();
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(modal(page)).toContainText("Name is required.");
  });

  test("E2E-CATEGORIES-004: edit a category name; its type stays locked", async ({ page, create }) => {
    await create("/categories", { name: "Hobbies", type: "Expense" });
    await page.goto("/categories");
    const hobbies = categoryRow(page, "Hobbies");
    await hobbies.hover();
    await hobbies.getByTitle("Edit category").click();
    await expect(modal(page).locator("label", { hasText: "Type" }).locator("xpath=following-sibling::app-select-input").getByRole("button")).toBeDisabled();
    await modal(page).getByPlaceholder("Category name").fill("Crafts");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(categoryRow(page, "Crafts")).toBeVisible();
    await expect(categoryRow(page, "Hobbies")).toHaveCount(0);
  });

  test("E2E-CATEGORIES-005: delete a category after confirming", async ({ page, create }) => {
    await create("/categories", { name: "Hobbies", type: "Expense" });
    await page.goto("/categories");
    const hobbies = categoryRow(page, "Hobbies");
    await hobbies.hover();
    await hobbies.getByTitle("Delete category").click();
    await page.locator("app-confirm-dialog").filter({ hasText: "Delete category" }).getByRole("button", { name: "Delete" }).click();
    await expect(categoryRow(page, "Hobbies")).toHaveCount(0);
  });

  test("E2E-CATEGORIES-006: system categories are shown but cannot be edited or deleted", async ({ page }) => {
    await page.goto("/categories");
    const salary = categoryRow(page, "Salary", section(page, "Income Categories"));
    await expect(salary.getByTitle("System category")).toBeVisible();
    await expect(salary.getByTitle("Edit category")).toHaveCount(0);
    await expect(salary.getByTitle("Delete category")).toHaveCount(0);
  });

  test("E2E-CATEGORIES-007: a new category can be used for a transaction", async ({ page, create }) => {
    await create("/wallets", { name: "Main Account", initialBalance: 500, currency: "USD" });
    await create("/categories", { name: "Pet Care", type: "Expense" });
    await page.goto("/");
    await page.getByRole("button", { name: "Add Transaction" }).click();
    await modal(page).getByPlaceholder("0").fill("45");
    await choose(modal(page), "Category", "Pet Care");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(page.locator("div.cursor-pointer", { hasText: "Pet Care" })).toContainText("-45");
  });

  test("E2E-CATEGORIES-008: a new emoji icon is created and used by a new category and an edited one", async ({ page, create }) => {
    await create("/categories", { name: "Hobbies", type: "Expense" });
    await page.goto("/categories");
    await page.getByRole("button", { name: "Add Category" }).click();
    await modal(page).getByPlaceholder("Category name").fill("Pet Care");
    await modal(page).getByPlaceholder("e.g. 🍔").fill("🐶");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(categoryRow(page, "Pet Care", section(page, "Expense Categories"))).toContainText("🐶");

    const hobbies = categoryRow(page, "Hobbies");
    await hobbies.hover();
    await hobbies.getByTitle("Edit category").click();
    await modal(page).getByPlaceholder("e.g. 🍔").fill("🎨");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(categoryRow(page, "Hobbies")).toContainText("🎨");

    await page.getByRole("button", { name: "Add Category" }).click();
    await expect(modal(page).getByTitle("Pet Care")).toContainText("🐶");
    await expect(modal(page).getByTitle("Hobbies")).toContainText("🎨");
  });
});
