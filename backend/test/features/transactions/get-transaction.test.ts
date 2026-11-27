import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("GetTransaction", () => {
  it("TXN-GET-001: missing token return 401", async () => {
    const res = await api(null, "GET", `/transactions/${crypto.randomUUID()}`);
    expect(res.status).toBe(401);
  });

  it("TXN-GET-002: owned transaction returns 200 and transaction data", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const id = (await api(user, "POST", "/transactions", { walletId, categoryId, amount: 40, type: "Income", date: "2025-01-20", note: "Salary payment" })).body.id;
    const res = await api(user, "GET", `/transactions/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    expect(res.body.walletId).toBe(walletId);
    expect(res.body.walletName).toBe("Main");
    expect(res.body.categoryId).toBe(categoryId);
    expect(res.body.categoryName).toBe("Salary");
    expect(res.body.type).toBe("Income");
    expect(res.body.note).toBe("Salary payment");
    expect(res.body.isTransfer).toBe(false);
  });

  it("TXN-GET-003: unknown id return 404", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "GET", `/transactions/${crypto.randomUUID()}`);
    expect(res.status).toBe(404);
  });

  it("TXN-GET-004: other user's transaction return 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const categoryId = (await api(owner, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const id = (await api(owner, "POST", "/transactions", { walletId, categoryId, amount: 10, type: "Income", date: "2025-01-21", note: "Bonus" })).body.id;
    const res = await api(other, "GET", `/transactions/${id}`);
    expect(res.status).toBe(404);
  });
});
