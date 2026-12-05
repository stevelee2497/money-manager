import { expect, type Page } from "@playwright/test";
import { choose, test, walletCard } from "./fixtures";

const modal = (page: Page) => page.locator("app-modal");
const row = (page: Page, note: string) => page.locator("div.cursor-pointer", { hasText: note });
const save = (page: Page) => modal(page).getByRole("button", { name: "Save", exact: true });

const FOOD = "sys-cat-06";
const SALARY = "sys-cat-01";

test.describe("transactions", () => {
  test("E2E-TRANSACTIONS-001: add an expense; the list and the wallet balance update", async ({ page, create }) => {
    await create("/wallets", { name: "Main Account", initialBalance: 1000, currency: "USD" });
    await page.goto("/");
    await page.getByRole("button", { name: "Add Transaction" }).click();
    await modal(page).getByPlaceholder("0").fill("250");
    await modal(page).locator("input[type=date]").fill("2026-03-15");
    await choose(modal(page), "Category", "Food & Drink");
    await modal(page).getByPlaceholder("Optional description").fill("Lunch with team");
    await save(page).click();
    await expect(row(page, "Lunch with team")).toContainText("Food & Drink");
    await expect(row(page, "Lunch with team")).toContainText("-250");
    await expect(row(page, "Lunch with team")).toContainText("15 Mar");
    await expect(walletCard(page, "Main Account")).toContainText("750");
  });

  test("E2E-TRANSACTIONS-002: add an income; the wallet balance grows", async ({ page, create }) => {
    await create("/wallets", { name: "Main Account", initialBalance: 1000, currency: "USD" });
    await page.goto("/");
    await page.getByRole("button", { name: "Add Transaction" }).click();
    await modal(page).getByPlaceholder("0").fill("2000");
    await modal(page).locator("input[type=date]").fill("2026-03-01");
    await choose(modal(page), "Type", "Income");
    await choose(modal(page), "Category", "Salary");
    await modal(page).getByPlaceholder("Optional description").fill("March pay");
    await save(page).click();
    await expect(row(page, "March pay")).toContainText("+2,000");
    await expect(walletCard(page, "Main Account")).toContainText("3,000");
  });

  test("E2E-TRANSACTIONS-003: an amount and a category are required", async ({ page, create }) => {
    await create("/wallets", { name: "Main Account", initialBalance: 0, currency: "USD" });
    await page.goto("/");
    await page.getByRole("button", { name: "Add Transaction" }).click();
    await save(page).click();
    await expect(modal(page)).toContainText("Amount must be greater than zero.");
    await modal(page).getByPlaceholder("0").fill("40");
    await save(page).click();
    await expect(modal(page)).toContainText("Category is required.");
  });

  test("E2E-TRANSACTIONS-004: the category list follows the chosen type", async ({ page, create }) => {
    await create("/wallets", { name: "Main Account", initialBalance: 0, currency: "USD" });
    await page.goto("/");
    await page.getByRole("button", { name: "Add Transaction" }).click();
    await modal(page).locator("label", { hasText: "Category" }).locator("xpath=following-sibling::app-select-input").getByRole("button").click();
    await expect(modal(page).getByRole("button", { name: "Food & Drink" })).toBeVisible();
    await expect(modal(page).getByRole("button", { name: "Salary" })).toHaveCount(0);
  });

  test("E2E-TRANSACTIONS-005: edit a transaction; the balance is recalculated", async ({ page, create }) => {
    const wallet = await create("/wallets", { name: "Main Account", initialBalance: 1000, currency: "USD" });
    await create("/transactions", { walletId: wallet, amount: 100, type: "Expense", date: "2026-03-15", note: "Coffee beans", categoryId: FOOD });
    await page.goto("/");
    await expect(walletCard(page, "Main Account")).toContainText("900");
    await row(page, "Coffee beans").click();
    await modal(page).getByPlaceholder("0").fill("300");
    await modal(page).getByPlaceholder("Optional description").fill("Espresso machine");
    await save(page).click();
    await expect(row(page, "Espresso machine")).toContainText("-300");
    await expect(row(page, "Coffee beans")).toHaveCount(0);
    await expect(walletCard(page, "Main Account")).toContainText("700");
  });

  test("E2E-TRANSACTIONS-006: delete a transaction after confirming; the balance is restored", async ({ page, create }) => {
    const wallet = await create("/wallets", { name: "Main Account", initialBalance: 1000, currency: "USD" });
    await create("/transactions", { walletId: wallet, amount: 100, type: "Expense", date: "2026-03-15", note: "Coffee beans", categoryId: FOOD });
    await page.goto("/");
    await row(page, "Coffee beans").click();
    await modal(page).getByRole("button", { name: "Delete" }).click();
    await page.locator("app-confirm-dialog").filter({ hasText: "Delete transaction" }).getByRole("button", { name: "Delete" }).click();
    await expect(row(page, "Coffee beans")).toHaveCount(0);
    await expect(walletCard(page, "Main Account")).toContainText("1,000");
  });

  test("E2E-TRANSACTIONS-007: the Income and Expense filters narrow the list", async ({ page, create }) => {
    const wallet = await create("/wallets", { name: "Main Account", initialBalance: 0, currency: "USD" });
    await create("/transactions", { walletId: wallet, amount: 500, type: "Income", date: "2026-03-01", note: "Paycheck", categoryId: SALARY });
    await create("/transactions", { walletId: wallet, amount: 20, type: "Expense", date: "2026-03-02", note: "Sandwich", categoryId: FOOD });
    await page.goto("/");
    await expect(row(page, "Paycheck")).toBeVisible();
    await expect(row(page, "Sandwich")).toBeVisible();
    await page.getByRole("button", { name: "Income", exact: true }).click();
    await expect(row(page, "Paycheck")).toBeVisible();
    await expect(row(page, "Sandwich")).toHaveCount(0);
    await page.getByRole("button", { name: "All", exact: true }).click();
    await page.getByRole("button", { name: "Expense", exact: true }).click();
    await expect(row(page, "Sandwich")).toBeVisible();
    await expect(row(page, "Paycheck")).toHaveCount(0);
  });

  test("E2E-TRANSACTIONS-008: the add transaction form fits a 375px phone screen", async ({ page, create }) => {
    await create("/wallets", { name: "Main Account", initialBalance: 0, currency: "USD" });
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");
    await page.getByRole("button", { name: "Add Transaction" }).click();
    await expect(save(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("E2E-TRANSACTIONS-009: save a transaction as a template, apply it in Add mode, then delete it", async ({ page, create }) => {
    const wallet = await create("/wallets", { name: "Main Account", initialBalance: 1000, currency: "USD" });
    await create("/wallets", { name: "Savings", initialBalance: 0, currency: "USD" });
    await create("/transactions", { walletId: wallet, amount: 5, type: "Expense", date: "2026-03-01", note: "Morning coffee", categoryId: FOOD });
    await page.goto("/");
    await row(page, "Morning coffee").click();
    await expect(modal(page).getByRole("button", { name: "Delete template" })).toHaveCount(0);
    await modal(page).getByRole("button", { name: "Save as template" }).click();
    await expect(modal(page)).toContainText("Template saved");
    await modal(page).getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("button", { name: "Add Transaction" }).click();
    await choose(modal(page), "Wallet", "Savings");
    await modal(page).getByRole("button", { name: /Food & Drink.*Morning coffee.*Main Account.*5/ }).click();
    await expect(modal(page).getByPlaceholder("0")).toHaveValue("5");
    await expect(modal(page).getByPlaceholder("Optional description")).toHaveValue("Morning coffee");
    await expect(modal(page).getByRole("button", { name: /Main Account/ }).first()).toBeVisible();
    await modal(page).getByRole("button", { name: "Delete template" }).click();
    await expect(modal(page).getByRole("button", { name: /Morning coffee/ })).toHaveCount(0);
  });
});
