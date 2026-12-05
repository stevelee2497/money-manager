import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("DeleteTemplateTransaction", () => {
  it("TEMPLATES-DELETE-001: missing token returns 401", async () => {
    const res = await api(null, "DELETE", `/template-transactions/${crypto.randomUUID()}`);
    expect(res.status).toBe(401);
  });

  it("TEMPLATES-DELETE-002: deletes own template", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const id = (await api(user, "POST", "/template-transactions", { walletId, categoryId, amount: 10, type: "Expense" })).body.id;
    const res = await api(user, "DELETE", `/template-transactions/${id}`);
    expect(res.status).toBe(200);
    expect((await api(user, "GET", "/template-transactions")).body).toEqual([]);
  });

  it("TEMPLATES-DELETE-003: unknown template id returns 404", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "DELETE", `/template-transactions/${crypto.randomUUID()}`);
    expect(res.status).toBe(404);
  });

  it("TEMPLATES-DELETE-004: other user's template returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const categoryId = (await api(owner, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const id = (await api(owner, "POST", "/template-transactions", { walletId, categoryId, amount: 10, type: "Expense" })).body.id;
    const res = await api(other, "DELETE", `/template-transactions/${id}`);
    expect(res.status).toBe(404);
    expect((await api(owner, "GET", "/template-transactions")).body).toHaveLength(1);
  });

  it("TEMPLATES-DELETE-005: nil GUID returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "DELETE", "/template-transactions/00000000-0000-0000-0000-000000000000");
    expect(res.status).toBe(400);
  });

  it("TEMPLATES-DELETE-006: deleting the wallet or category removes its templates", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const otherWalletId = (await api(user, "POST", "/wallets", { name: "Other", initialBalance: 0, currency: "USD" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const otherCategoryId = (await api(user, "POST", "/categories", { name: "Fun", type: "Expense" })).body.id;
    await api(user, "POST", "/template-transactions", { walletId, categoryId, amount: 10, type: "Expense" });
    await api(user, "POST", "/template-transactions", { walletId: otherWalletId, categoryId: otherCategoryId, amount: 20, type: "Expense" });
    await api(user, "DELETE", `/wallets/${walletId}`);
    expect((await api(user, "GET", "/template-transactions")).body).toHaveLength(1);
    await api(user, "DELETE", `/categories/${otherCategoryId}`);
    expect((await api(user, "GET", "/template-transactions")).body).toEqual([]);
  });
});
