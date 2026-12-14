import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";

const modal = (page: Page) => page.locator("app-modal");
const row = (page: Page, title: string) => page.locator("app-todo-row").filter({ hasText: title });

test.describe("todos", () => {
  test("E2E-TODO-001: add a todo with a due date and notes", async ({ page }) => {
    await page.goto("/todos");
    await page.getByRole("button", { name: "Add todo" }).click();
    await modal(page).getByPlaceholder("Todo title").fill("Pay rent");
    await modal(page).getByLabel("Due date").fill("2099-01-05");
    await modal(page).getByPlaceholder("Notes").fill("Before the 5th");
    await expect(modal(page).getByLabel("Important")).toHaveCount(0);
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(row(page, "Pay rent")).toContainText("05 Jan");
    await expect(row(page, "Pay rent")).toContainText("Before the 5th");
    await expect(row(page, "Pay rent").getByRole("button", { name: "Mark important" })).toBeVisible();
  });

  test("E2E-TODO-002: a todo needs a title", async ({ page }) => {
    await page.goto("/todos");
    await page.getByRole("button", { name: "Add todo" }).click();
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(modal(page)).toContainText("Title is required.");
  });

  test("E2E-TODO-003: open todos list important first, then by due date", async ({ page, create }) => {
    await create("/todos", { title: "No date" });
    await create("/todos", { title: "Later", dueDate: "2099-03-01" });
    await create("/todos", { title: "Sooner", dueDate: "2099-01-01" });
    await create("/todos", { title: "Starred", dueDate: "2099-05-01", important: true });
    await page.goto("/todos");
    await expect(page.locator("app-todo-row")).toHaveText([/Starred/, /Sooner/, /Later/, /No date/]);
  });

  test("E2E-TODO-004: an overdue due date is red", async ({ page, create }) => {
    await create("/todos", { title: "Old task", dueDate: "2020-01-01" });
    await create("/todos", { title: "Future task", dueDate: "2099-01-01" });
    await page.goto("/todos");
    await expect(row(page, "Old task").getByTestId("todo-due")).toHaveClass(/text-red-600/);
    await expect(row(page, "Future task").getByTestId("todo-due")).not.toHaveClass(/text-red-600/);
  });

  test("E2E-TODO-005: ticking a todo moves it under the Completed divider and back", async ({ page, create }) => {
    await create("/todos", { title: "Pay rent" });
    await page.goto("/todos");
    await expect(page.getByText("Completed (")).toHaveCount(0);
    await row(page, "Pay rent").getByRole("button", { name: "Mark complete" }).click();
    await expect(page.getByText("Completed (1)")).toBeVisible();
    await expect(row(page, "Pay rent").getByRole("button", { name: "Mark incomplete" })).toBeVisible();
    await row(page, "Pay rent").getByRole("button", { name: "Mark incomplete" }).click();
    await expect(page.getByText("Completed (")).toHaveCount(0);
  });

  test("E2E-TODO-006: tap a todo to edit its title", async ({ page, create }) => {
    await create("/todos", { title: "Pay rent" });
    await page.goto("/todos");
    await expect(row(page, "Pay rent").getByRole("button", { name: "Edit todo" })).toHaveCount(0);
    await row(page, "Pay rent").getByText("Pay rent").click();
    await modal(page).getByPlaceholder("Todo title").fill("Pay electricity");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(row(page, "Pay electricity")).toBeVisible();
    await expect(row(page, "Pay rent")).toHaveCount(0);
  });

  test("E2E-TODO-007: delete a todo after confirming", async ({ page, create }) => {
    await create("/todos", { title: "Pay rent" });
    await page.goto("/todos");
    await row(page, "Pay rent").getByText("Pay rent").click();
    await modal(page).getByRole("button", { name: "Delete" }).click();
    await page.locator("app-confirm-dialog").filter({ hasText: "Delete todo" }).getByRole("button", { name: "Delete" }).click();
    await expect(row(page, "Pay rent")).toHaveCount(0);
  });

  test("E2E-TODO-008: the top bar links to the todo page", async ({ page }) => {
    await page.goto("/");
    await page.getByTitle("Todo").click();
    await expect(page).toHaveURL(/\/todos$/);
    await expect(page.getByRole("button", { name: "Add todo" })).toBeVisible();
  });

  test("E2E-TODO-009: tapping the star marks a todo important and moves it first, without opening the modal", async ({ page, create }) => {
    await create("/todos", { title: "First", dueDate: "2099-01-01" });
    await create("/todos", { title: "Second", dueDate: "2099-02-01" });
    await page.goto("/todos");
    await row(page, "Second").getByRole("button", { name: "Mark important" }).click();
    await expect(modal(page)).toHaveCount(0);
    await expect(page.locator("app-todo-row")).toHaveText([/Second/, /First/]);
    await row(page, "Second").getByRole("button", { name: "Remove important" }).click();
    await expect(page.locator("app-todo-row")).toHaveText([/First/, /Second/]);
  });

  test("E2E-TODO-010: a new todo shows before the server answers and is locked until saved", async ({ page }) => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/todos", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      await gate;
      await route.continue();
    });
    await page.goto("/todos");
    await page.getByRole("button", { name: "Add todo" }).click();
    await modal(page).getByPlaceholder("Todo title").fill("Pay rent");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(modal(page)).toHaveCount(0);
    await expect(row(page, "Pay rent")).toBeVisible();
    await expect(row(page, "Pay rent").getByRole("button", { name: "Mark important" })).toBeDisabled();
    release();
    await expect(row(page, "Pay rent").getByRole("button", { name: "Mark important" })).toBeEnabled();
  });

  test("E2E-TODO-011: a failed create removes the optimistic todo", async ({ page }) => {
    await page.route("**/api/todos", (route) => (route.request().method() === "POST" ? route.fulfill({ status: 500, json: { code: "ERR", message: "Boom" } }) : route.continue()));
    await page.goto("/todos");
    await page.getByRole("button", { name: "Add todo" }).click();
    await modal(page).getByPlaceholder("Todo title").fill("Pay rent");
    await modal(page).getByRole("button", { name: "Save" }).click();
    await expect(row(page, "Pay rent")).toHaveCount(0);
  });
});
