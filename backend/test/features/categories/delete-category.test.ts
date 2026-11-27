import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("DeleteCategory", () => {
  it("CATS-DELETE-001: no token returns 401", async () => {
    const res = await api(null, "DELETE", `/categories/${crypto.randomUUID()}`);
    expect(res.status).toBe(401);
  });

  it("CATS-DELETE-002: owned unused category returns 200", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const categoryId = (await api(user, "POST", "/categories", { name: "Category", type: "Expense", icon: "🏷️" })).body.id;
    const res = await api(user, "DELETE", `/categories/${categoryId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const list = await api(user, "GET", "/categories");
    expect(list.body.some((x: any) => x.id === categoryId)).toBe(false);
  });

  it("CATS-DELETE-003: system category returns 403", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const list = await api(user, "GET", "/categories?type=Expense");
    expect(list.status).toBe(200);
    const systemCategory = list.body.find((x: any) => x.isSystem);
    const res = await api(user, "DELETE", `/categories/${systemCategory.id}`);
    expect(res.status).toBe(403);
  });

  it("CATS-DELETE-004: other user's category returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const categoryId = (await api(owner, "POST", "/categories", { name: "Category", type: "Expense", icon: "🏷️" })).body.id;
    const res = await api(other, "DELETE", `/categories/${categoryId}`);
    expect(res.status).toBe(404);
  });

  it("CATS-DELETE-005: unknown id returns 404", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "DELETE", `/categories/${crypto.randomUUID()}`);
    expect(res.status).toBe(404);
  });

  it("CATS-DELETE-006: category with referenced transactions returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 100, currency: "USD" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Category", type: "Expense", icon: "🏷️" })).body.id;
    const txn = await api(user, "POST", "/transactions", { walletId, amount: 20, type: "Expense", date: "2025-03-01", note: "Txn", categoryId });
    expect(txn.status).toBe(200);
    const res = await api(user, "DELETE", `/categories/${categoryId}`);
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("Category is in use by transactions");
  });
});
