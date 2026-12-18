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

  test("E2E-HABITS-007: long-press and drag reorders habits and survives reload", async ({ page, create }) => {
    await create("/habits", { name: "Water", icon: "💧" });
    await create("/habits", { name: "Run", icon: "🏃" });
    await create("/habits", { name: "Read", icon: "📚" });
    await page.goto("/habits");
    const names = page.locator("app-habit-card");
    await expect(names).toHaveCount(3);
    const from = await card(page, "Water").boundingBox();
    const to = await card(page, "Read").boundingBox();
    await page.mouse.move(from!.x + from!.width / 2, from!.y + from!.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(500);
    await page.mouse.move(to!.x + to!.width / 2, to!.y + to!.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(names.nth(2)).toContainText("Water");
    await page.reload();
    await expect(names.nth(0)).toContainText("Run");
    await expect(names.nth(2)).toContainText("Water");
    await expect(card(page, "Water").getByTestId("habit-count")).toHaveText("0");
  });

  test("E2E-HABITS-006: the top bar links to the habits page", async ({ page }) => {
    await page.goto("/");
    await page.getByTitle("Habits").click();
    await expect(page).toHaveURL(/\/habits$/);
    await expect(page.getByRole("button", { name: "Add habit" })).toBeVisible();
  });
});
