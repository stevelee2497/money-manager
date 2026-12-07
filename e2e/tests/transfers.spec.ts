import { expect, type Page } from "@playwright/test";
import { choose, test, walletCard } from "./fixtures";

const modal = (page: Page) => page.locator("app-modal");
const transfer = (page: Page) => page.getByRole("button", { name: "Transfer", exact: true });
const save = (page: Page) => modal(page).getByRole("button", { name: "Save" });

test.describe("transfers", () => {
  test("E2E-TRANSFERS-001: transfer between wallets updates both balances and the list", async ({ page, create }) => {
    await create("/wallets", { name: "Checking", initialBalance: 1000, currency: "USD" });
    await create("/wallets", { name: "Savings", initialBalance: 200, currency: "USD" });
    await page.goto("/");
    await transfer(page).click();
    await choose(modal(page), "From Wallet", "Checking");
    await choose(modal(page), "To Wallet", "Savings");
    await modal(page).getByPlaceholder("0").fill("300");
    await modal(page).locator("input[type=date]").fill("2026-03-20");
    await modal(page).getByPlaceholder("Optional description").fill("Monthly saving");
    await save(page).click();
    await expect(walletCard(page, "Checking")).toContainText("700");
    await expect(walletCard(page, "Savings")).toContainText("500");
    await expect(page.getByText("Monthly saving").first()).toBeVisible();
    await expect(page.getByText("20 Mar").first()).toBeVisible();
  });

  test("E2E-TRANSFERS-002: the source and destination are required", async ({ page, create }) => {
    await create("/wallets", { name: "Checking", initialBalance: 1000, currency: "USD" });
    await create("/wallets", { name: "Savings", initialBalance: 0, currency: "USD" });
    await page.goto("/");
    await transfer(page).click();
    await save(page).click();
    await expect(modal(page)).toContainText("Select a source wallet.");
    await choose(modal(page), "From Wallet", "Checking");
    await save(page).click();
    await expect(modal(page)).toContainText("Select a destination wallet.");
  });

  test("E2E-TRANSFERS-003: the amount must be greater than zero", async ({ page, create }) => {
    await create("/wallets", { name: "Checking", initialBalance: 1000, currency: "USD" });
    await create("/wallets", { name: "Savings", initialBalance: 0, currency: "USD" });
    await page.goto("/");
    await transfer(page).click();
    await choose(modal(page), "From Wallet", "Checking");
    await choose(modal(page), "To Wallet", "Savings");
    await save(page).click();
    await expect(modal(page)).toContainText("Amount must be greater than zero.");
  });

  test("E2E-TRANSFERS-004: a wallet cannot be both source and destination", async ({ page, create }) => {
    await create("/wallets", { name: "Checking", initialBalance: 1000, currency: "USD" });
    await create("/wallets", { name: "Savings", initialBalance: 0, currency: "USD" });
    await page.goto("/");
    await transfer(page).click();
    await choose(modal(page), "From Wallet", "Checking");
    await modal(page).locator("label", { hasText: "To Wallet" }).locator("xpath=following-sibling::app-select-input").getByRole("button").click();
    await expect(modal(page).getByRole("button", { name: "Savings" })).toBeVisible();
    await expect(modal(page).getByRole("button", { name: "Checking" })).toHaveCount(1);
  });

  test("E2E-TRANSFERS-005: with a single wallet there is nowhere to transfer to", async ({ page, create }) => {
    await create("/wallets", { name: "Only Wallet", initialBalance: 100, currency: "USD" });
    await page.goto("/");
    await transfer(page).click();
    await choose(modal(page), "From Wallet", "Only Wallet");
    await expect(save(page)).toBeDisabled();
  });

  test("E2E-TRANSFERS-006: edit a transfer from the list", async ({ page, create }) => {
    const checking = await create("/wallets", { name: "Checking", initialBalance: 1000, currency: "USD" });
    const savings = await create("/wallets", { name: "Savings", initialBalance: 200, currency: "USD" });
    await create("/transfers", { fromWalletId: checking, toWalletId: savings, amount: 300, date: "2026-03-20", note: "Monthly saving" });
    await page.goto("/");
    await page.getByText("Monthly saving").first().click();
    await expect(modal(page)).toContainText("Edit Transfer");
    await modal(page).getByPlaceholder("0").fill("100");
    await modal(page).getByPlaceholder("Optional description").fill("Smaller saving");
    await save(page).click();
    await expect(walletCard(page, "Checking")).toContainText("900");
    await expect(walletCard(page, "Savings")).toContainText("300");
    await expect(page.getByText("Smaller saving").first()).toBeVisible();
  });
});
