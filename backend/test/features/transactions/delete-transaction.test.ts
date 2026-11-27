import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("DeleteTransaction", () => {
  it("TXN-DELETE-001: missing token returns 401", async () => {
    const res = await api(null, "DELETE", `/transactions/${crypto.randomUUID()}`);
    expect(res.status).toBe(401);
  });

  it("TXN-DELETE-002: income transaction deletion recomputes wallet balance", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const id = (await api(user, "POST", "/transactions", { walletId, categoryId, amount: 25, type: "Income", date: "2025-01-30", note: "Bonus" })).body.id;
    const res = await api(user, "DELETE", `/transactions/${id}`);
    expect(res.status).toBe(200);
    expect((await api(user, "GET", `/wallets/${walletId}`)).body.balance).toBe(100);
  });

  it("TXN-DELETE-003: expense transaction deletion recomputes wallet balance", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const id = (await api(user, "POST", "/transactions", { walletId, categoryId, amount: 25, type: "Expense", date: "2025-01-31", note: "Lunch" })).body.id;
    const res = await api(user, "DELETE", `/transactions/${id}`);
    expect(res.status).toBe(200);
    expect((await api(user, "GET", `/wallets/${walletId}`)).body.balance).toBe(100);
  });

  it("TXN-DELETE-004: transfer transaction deletion returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromWalletId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const toWalletId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD", icon: "💳" })).body.id;
    await api(user, "POST", "/transfers", { fromWalletId, toWalletId, amount: 30, date: "2025-02-01", note: "Move" });
    const list = await api(user, "GET", `/transactions?walletIds=${fromWalletId}&limit=100`);
    const transferTransactionId = list.body.items.filter((x: any) => x.isTransfer)[0].id;
    expect(list.body.items.filter((x: any) => x.isTransfer)).toHaveLength(1);
    const res = await api(user, "DELETE", `/transactions/${transferTransactionId}`);
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("Transfer transactions cannot be deleted directly");
  });

  it("TXN-DELETE-005: unknown transaction id returns 404", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "DELETE", `/transactions/${crypto.randomUUID()}`);
    expect(res.status).toBe(404);
  });

  it("TXN-DELETE-006: other user's transaction returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const categoryId = (await api(owner, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const id = (await api(owner, "POST", "/transactions", { walletId, categoryId, amount: 25, type: "Income", date: "2025-02-02", note: "Bonus" })).body.id;
    const res = await api(other, "DELETE", `/transactions/${id}`);
    expect(res.status).toBe(404);
  });
});
