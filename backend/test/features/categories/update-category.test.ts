import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("UpdateCategory", () => {
  it("CATS-UPDATE-001: missing token returns 401", async () => {
    const res = await api(null, "PATCH", `/categories/${crypto.randomUUID()}`, { name: "Updated", icon: "✏️" });
    expect(res.status).toBe(401);
  });

  it("CATS-UPDATE-002: valid data returns 200", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const categoryId = (await api(user, "POST", "/categories", { name: "Category", type: "Expense", icon: "🏷️" })).body.id;
    const res = await api(user, "PATCH", `/categories/${categoryId}`, { name: "Updated", icon: "🏷️" });
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(categoryId);
    const updated = (await api(user, "GET", "/categories")).body.find((x: any) => x.id === categoryId);
    expect(updated.name).toBe("Updated");
    expect(updated.icon).toBe("🏷️");
  });

  it("CATS-UPDATE-003: only icon returns 200 and keeps name", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const categoryId = (await api(user, "POST", "/categories", { name: "Category", type: "Expense", icon: "🏷️" })).body.id;
    const res = await api(user, "PATCH", `/categories/${categoryId}`, { icon: "✏️" });
    expect(res.status).toBe(200);
    const updated = (await api(user, "GET", "/categories")).body.find((x: any) => x.id === categoryId);
    expect(updated.name).toBe("Category");
    expect(updated.icon).toBe("✏️");
  });

  it("CATS-UPDATE-004: system category returns 403", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const list = await api(user, "GET", "/categories?type=Expense");
    expect(list.status).toBe(200);
    const systemCategory = list.body.find((x: any) => x.isSystem);
    const res = await api(user, "PATCH", `/categories/${systemCategory.id}`, { name: "System", icon: "🚫" });
    expect(res.status).toBe(403);
  });

  it("CATS-UPDATE-005: other user's category returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const categoryId = (await api(owner, "POST", "/categories", { name: "Category", type: "Income", icon: "🏷️" })).body.id;
    const res = await api(other, "PATCH", `/categories/${categoryId}`, { name: "OtherUser", icon: "🚫" });
    expect(res.status).toBe(404);
  });

  it("CATS-UPDATE-006: unknown id returns 404", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "PATCH", `/categories/${crypto.randomUUID()}`, { name: "Unknown", icon: "🏷️" });
    expect(res.status).toBe(404);
  });

  it("CATS-UPDATE-007: empty id returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "PATCH", "/categories/00000000-0000-0000-0000-000000000000", { name: "Test" });
    expect(res.status).toBe(400);
  });
});
