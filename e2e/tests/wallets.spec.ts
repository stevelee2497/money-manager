import { expect, test as base, type Page } from "@playwright/test";
import { apiFor, signIn, test, walletCard } from "./fixtures";

const modal = (page: Page) => page.locator("app-modal");
const totalBalance = (page: Page) => page.locator("div.cursor-pointer", { hasText: "Total Balance" });
const confirmDialog = (page: Page, title: string) => page.locator("app-confirm-dialog").filter({ hasText: title });

test.describe("wallets", () => {
  test("E2E-WALLETS-001: create a wallet with an opening balance and an icon", async ({ page }) => {
    await page.goto("/");
    await page.getByText("Add Wallet").click();
    await modal(page).getByPlaceholder("e.g. Main Account").fill("Main Account");
    await modal(page).locator("input[type=number]").fill("1500");
    await modal(page).getByTitle("Bank").click();
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(walletCard(page, "Main Account")).toContainText("1,500");
    await expect(walletCard(page, "Main Account")).toContainText("🏦");
    await expect(totalBalance(page)).toContainText("1,500");
  });

  test("E2E-WALLETS-002: a wallet needs a name and a currency", async ({ page }) => {
    await page.goto("/");
    await page.getByText("Add Wallet").click();
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(modal(page)).toContainText("Name is required.");
    await modal(page).getByPlaceholder("e.g. Main Account").fill("Main Account");
    await modal(page).getByPlaceholder("USD").fill("");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(modal(page)).toContainText("Currency is required.");
  });

  test("E2E-WALLETS-003: edit a wallet name; the opening balance stays locked", async ({ page, create }) => {
    await create("/wallets", { name: "Old Name", initialBalance: 200, currency: "USD" });
    await page.goto("/");
    await walletCard(page, "Old Name").getByTitle("Edit").click();
    await expect(modal(page).locator("input[type=number]")).toBeDisabled();
    await modal(page).getByPlaceholder("e.g. Main Account").fill("New Name");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(walletCard(page, "New Name")).toBeVisible();
    await expect(walletCard(page, "Old Name")).toHaveCount(0);
  });

  test("E2E-WALLETS-004: delete a wallet after confirming", async ({ page, create }) => {
    await create("/wallets", { name: "Doomed", initialBalance: 0, currency: "USD" });
    await create("/wallets", { name: "Survivor", initialBalance: 0, currency: "USD" });
    await page.goto("/");
    await walletCard(page, "Doomed").getByTitle("Delete").click();
    await confirmDialog(page, "Delete wallet").getByRole("button", { name: "Delete" }).click();
    await expect(walletCard(page, "Doomed")).toHaveCount(0);
    await expect(walletCard(page, "Survivor")).toBeVisible();
  });

  test("E2E-WALLETS-005: cancelling the delete confirmation keeps the wallet", async ({ page, create }) => {
    await create("/wallets", { name: "Keeper", initialBalance: 0, currency: "USD" });
    await page.goto("/");
    await walletCard(page, "Keeper").getByTitle("Delete").click();
    await confirmDialog(page, "Delete wallet").getByRole("button", { name: "Cancel" }).click();
    await expect(walletCard(page, "Keeper")).toBeVisible();
  });

  test("E2E-WALLETS-006: the total balance adds up every wallet and selecting a wallet narrows the list", async ({ page, create }) => {
    const savings = await create("/wallets", { name: "Savings", initialBalance: 700, currency: "USD" });
    await create("/wallets", { name: "Cash", initialBalance: 300, currency: "USD" });
    await create("/transactions", { walletId: savings, amount: 50, type: "Expense", date: "2026-03-15", note: "Savings fee", categoryId: "sys-cat-09" });
    await page.goto("/");
    await expect(totalBalance(page)).toContainText("950");
    await expect(page.getByText("Savings fee")).toBeVisible();
    await walletCard(page, "Cash").click();
    await expect(page.getByText("Selected balance")).toBeVisible();
    await expect(page.getByText("No transactions found.")).toBeVisible();
    await expect(page.getByText("Savings fee")).toHaveCount(0);
  });

  test("E2E-WALLETS-007: the wallet list fits a 375px phone screen", async ({ page, create }) => {
    await create("/wallets", { name: "Main Account", initialBalance: 1500, currency: "USD" });
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");
    await expect(walletCard(page, "Main Account")).toBeVisible();
    await page.getByText("Add Wallet").click();
    await expect(modal(page).getByRole("button", { name: "Save" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

base.describe("data isolation", () => {
  base("E2E-WALLETS-008: a second user sees none of the first user's wallets", async ({ browser, request }) => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const stranger = `auth0|${crypto.randomUUID()}`;
    await apiFor(request, owner)("/wallets", { name: "Private Vault", initialBalance: 999, currency: "USD" });
    const ownerContext = await browser.newContext();
    await signIn(ownerContext, owner);
    const ownerPage = await ownerContext.newPage();
    await ownerPage.goto("/");
    await expect(walletCard(ownerPage, "Private Vault")).toBeVisible();

    const strangerContext = await browser.newContext();
    await signIn(strangerContext, stranger);
    const strangerPage = await strangerContext.newPage();
    await strangerPage.goto("/");
    await expect(totalBalance(strangerPage)).toBeVisible();
    await expect(strangerPage.getByText("Private Vault")).toHaveCount(0);
    await ownerContext.close();
    await strangerContext.close();
  });

  test("E2E-WALLETS-009: a new emoji icon is created and used by a new wallet and an edited one", async ({ page, create }) => {
    await create("/wallets", { name: "Old Name", initialBalance: 0, currency: "USD" });
    await page.goto("/");
    await page.getByText("Add Wallet").click();
    await modal(page).getByPlaceholder("e.g. Main Account").fill("Travel Fund");
    await modal(page).getByPlaceholder("e.g. 🍔").fill("✈️");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(walletCard(page, "Travel Fund")).toContainText("✈️");

    await walletCard(page, "Old Name").getByTitle("Edit").click();
    await modal(page).getByPlaceholder("e.g. 🍔").fill("🎁");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(walletCard(page, "Old Name")).toContainText("🎁");

    await page.getByText("Add Wallet").click();
    await expect(modal(page).getByTitle("Travel Fund")).toContainText("✈️");
  });
});
