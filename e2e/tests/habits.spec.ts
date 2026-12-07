import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";

const modal = (page: Page) => page.locator("app-modal");
const card = (page: Page, name: string) => page.locator("app-habit-card").filter({ hasText: name });

test.describe("habits", () => {
  test("E2E-HABITS-001: add a habit from the add card", async ({ page }) => {
    await page.goto("/habits");
    await page.getByRole("button", { name: "Add habit" }).click();
    await modal(page).getByPlaceholder("Habit name").fill("Drink water");
    await modal(page).getByLabel("Icon").fill("☕");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(card(page, "Drink water")).toContainText("0");
    await expect(card(page, "Drink water")).toContainText("☕");
  });

  test("E2E-HABITS-002: a habit needs a name", async ({ page }) => {
    await page.goto("/habits");
    await page.getByRole("button", { name: "Add habit" }).click();
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(modal(page)).toContainText("Name is required.");
  });

  test("E2E-HABITS-003: tapping a card logs it and adds a square", async ({ page, create }) => {
    await create("/habits", { name: "Stretch", icon: "🧘" });
    await page.goto("/habits");
    const stretch = card(page, "Stretch");
    await expect(stretch.getByTestId("habit-count")).toHaveText("0");
    await stretch.getByRole("button", { name: "Log Stretch" }).click();
    await stretch.getByRole("button", { name: "Log Stretch" }).click();
    await expect(stretch.getByTestId("habit-count")).toHaveText("2");
    await expect(stretch.getByTestId("habit-square")).toHaveCount(2);
  });

  test("E2E-HABITS-004: edit a habit name without logging it", async ({ page, create }) => {
    await create("/habits", { name: "Stretch", icon: "🧘" });
    await page.goto("/habits");
    await card(page, "Stretch").getByRole("button", { name: "Edit habit" }).click();
    await modal(page).getByPlaceholder("Habit name").fill("Yoga");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(card(page, "Yoga").getByTestId("habit-count")).toHaveText("0");
    await expect(card(page, "Stretch")).toHaveCount(0);
  });

  test("E2E-HABITS-005: delete a habit after confirming", async ({ page, create }) => {
    await create("/habits", { name: "Stretch", icon: "🧘" });
    await page.goto("/habits");
    await card(page, "Stretch").getByRole("button", { name: "Edit habit" }).click();
    await modal(page).getByRole("button", { name: "Delete" }).click();
    await page.locator("app-confirm-dialog").filter({ hasText: "Delete habit" }).getByRole("button", { name: "Delete" }).click();
    await expect(card(page, "Stretch")).toHaveCount(0);
  });

  test("E2E-HABITS-006: the top bar links to the habits page", async ({ page }) => {
    await page.goto("/");
    await page.getByTitle("Habits").click();
    await expect(page).toHaveURL(/\/habits$/);
    await expect(page.getByRole("button", { name: "Add habit" })).toBeVisible();
  });
});
