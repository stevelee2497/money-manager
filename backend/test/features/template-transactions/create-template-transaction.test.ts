import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("CreateTemplateTransaction", () => {
  it("TEMPLATES-CREATE-001: missing token returns 401", async () => {
    const res = await api(null, "POST", "/template-transactions", { walletId: crypto.randomUUID(), categoryId: crypto.randomUUID(), amount: 10, type: "Expense" });
    expect(res.status).toBe(401);
  });

  it("TEMPLATES-CREATE-002: valid template returns its id", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const res = await api(user, "POST", "/template-transactions", { walletId, categoryId, amount: 30, type: "Expense", note: "Coffee" });
    expect(res.status).toBe(200);
    expect(res.body.id).toBeTruthy();
  });

  it("TEMPLATES-CREATE-003: zero amount returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const res = await api(user, "POST", "/template-transactions", { walletId, categoryId, amount: 0, type: "Expense" });
    expect(res.status).toBe(400);
  });

  it("TEMPLATES-CREATE-004: missing wallet id returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const categoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const res = await api(user, "POST", "/template-transactions", { categoryId, amount: 10, type: "Expense" });
    expect(res.status).toBe(400);
  });

  it("TEMPLATES-CREATE-005: other user's wallet returns 400", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const otherWalletId = (await api(other, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const categoryId = (await api(owner, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const res = await api(owner, "POST", "/template-transactions", { walletId: otherWalletId, categoryId, amount: 10, type: "Expense" });
    expect(res.status).toBe(400);
  });

  it("TEMPLATES-CREATE-006: other user's category returns 400", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const otherCategoryId = (await api(other, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const res = await api(owner, "POST", "/template-transactions", { walletId, categoryId: otherCategoryId, amount: 10, type: "Expense" });
    expect(res.status).toBe(400);
  });
});
