import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("ListTemplateTransactions", () => {
  it("TEMPLATES-LIST-001: missing token returns 401", async () => {
    const res = await api(null, "GET", "/template-transactions");
    expect(res.status).toBe(401);
  });

  it("TEMPLATES-LIST-002: returns own templates newest first", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/template-transactions", { walletId, categoryId, amount: 10, type: "Expense", note: "First" });
    await api(user, "POST", "/template-transactions", { walletId, categoryId, amount: 20, type: "Expense" });
    const res = await api(user, "GET", "/template-transactions");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toMatchObject({ walletId, categoryId, amount: 20, type: "Expense" });
    expect(res.body[0].note).toBeUndefined();
    expect(res.body[1]).toMatchObject({ amount: 10, note: "First" });
  });

  it("TEMPLATES-LIST-003: other user's templates are not listed", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const categoryId = (await api(owner, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(owner, "POST", "/template-transactions", { walletId, categoryId, amount: 10, type: "Expense" });
    const res = await api(other, "GET", "/template-transactions");
    expect(res.body).toEqual([]);
  });
});
