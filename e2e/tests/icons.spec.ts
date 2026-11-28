import { expect, type Page } from "@playwright/test";
import { choose, test, walletCard } from "./fixtures";

const modal = (page: Page) => page.locator("app-modal");
const iconCard = (page: Page, name: string) => page.locator("div.group").filter({ has: page.getByText(name, { exact: true }) }).first();
const ONE_PIXEL_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const HEART_PATH = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />';

test.describe("icons", () => {
  test("E2E-ICONS-001: a custom emoji icon appears in the library and in the wallet icon picker", async ({ page }) => {
    await page.goto("/categories");
    await page.getByRole("button", { name: "Add Icon" }).click();
    await modal(page).getByPlaceholder("Icon name").fill("Piggy Bank");
    await choose(modal(page), "Group", "Wallet");
    await modal(page).getByPlaceholder("e.g. 💳").fill("🐷");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(iconCard(page, "Piggy Bank")).toContainText("🐷");

    await page.getByRole("link", { name: "Wallets" }).click();
    await page.getByText("Add Wallet").click();
    await expect(modal(page).getByTitle("Piggy Bank")).toContainText("🐷");
  });

  test("E2E-ICONS-002: an icon needs a name and a value", async ({ page }) => {
    await page.goto("/categories");
    await page.getByRole("button", { name: "Add Icon" }).click();
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(modal(page)).toContainText("Name is required.");
    await modal(page).getByPlaceholder("Icon name").fill("Nameless");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(modal(page)).toContainText("Icon value is required.");
  });

  test("E2E-ICONS-003: upload an image icon and see it rendered from the server", async ({ page }) => {
    await page.goto("/categories");
    await page.getByRole("button", { name: "Add Icon" }).click();
    await modal(page).getByPlaceholder("Icon name").fill("Pixel");
    await modal(page).getByRole("button", { name: "Image Upload" }).click();
    await modal(page).locator("input[type=file]").setInputFiles({ name: "pixel.png", mimeType: "image/png", buffer: ONE_PIXEL_PNG });
    await expect(modal(page)).toContainText("/api/icons/files/");
    await modal(page).getByRole("button", { name: "Save" }).click();
    const image = iconCard(page, "Pixel").locator("img");
    await expect(image).toHaveAttribute("src", /\/api\/icons\/files\//);
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
  });

  test("E2E-ICONS-004: an SVG path icon is drawn in the library", async ({ page }) => {
    await page.goto("/categories");
    await page.getByRole("button", { name: "Add Icon" }).click();
    await modal(page).getByPlaceholder("Icon name").fill("Heart");
    await modal(page).getByRole("button", { name: "SVG Path" }).click();
    await modal(page).locator("textarea").fill(HEART_PATH);
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(iconCard(page, "Heart").locator("app-icon svg path")).toHaveCount(1);
  });

  test("E2E-ICONS-005: edit and delete a custom icon", async ({ page, create }) => {
    await create("/icons", { name: "Old Icon", value: "🧪", group: "General", sortOrder: 0 });
    await page.goto("/categories");
    await iconCard(page, "Old Icon").hover();
    await iconCard(page, "Old Icon").getByTitle("Edit").first().click();
    await modal(page).getByPlaceholder("Icon name").fill("New Icon");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(iconCard(page, "New Icon")).toBeVisible();
    await expect(iconCard(page, "Old Icon")).toHaveCount(0);

    await iconCard(page, "New Icon").hover();
    await iconCard(page, "New Icon").getByTitle("Delete").click();
    await page.locator("app-confirm-dialog").filter({ hasText: "Delete icon" }).getByRole("button", { name: "Delete" }).click();
    await expect(iconCard(page, "New Icon")).toHaveCount(0);
  });

  test("E2E-ICONS-006: system icons are locked", async ({ page }) => {
    await page.goto("/categories");
    const bank = iconCard(page, "Bank");
    await expect(bank.getByTitle("System icon")).toBeVisible();
    await expect(bank.getByTitle("Edit")).toHaveCount(0);
  });

  test("E2E-ICONS-007: a custom wallet icon is used by a wallet", async ({ page, create }) => {
    await create("/icons", { name: "Rocket", value: "🚀", group: "Wallet", sortOrder: 0 });
    await page.goto("/");
    await page.getByText("Add Wallet").click();
    await modal(page).getByPlaceholder("e.g. Main Account").fill("Moonshot Fund");
    await modal(page).getByTitle("Rocket").click();
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(walletCard(page, "Moonshot Fund")).toContainText("🚀");
  });
});
