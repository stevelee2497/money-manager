import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("GetWallet", () => {
  it("WALLETS-GET-001: without token returns 401", async () => {
    const res = await api(null, "GET", `/wallets/${crypto.randomUUID()}`);
    expect(res.status).toBe(401);
  });

  it("WALLETS-GET-002: owned wallet id returns wallet data", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/wallets", { name: "Travel", initialBalance: 200, currency: "GBP", icon: "✈️" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    await api(user, "POST", "/transactions", { walletId: id, amount: 50, type: "Income", date: "2025-01-12", note: "Pay", categoryId: incomeCategoryId });

    const res = await api(user, "GET", `/wallets/${id}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    expect(res.body.currency).toBe("GBP");
    expect(res.body.icon).toBe("✈️");
    expect(res.body.balance).toBe(250);
  });

  it("WALLETS-GET-003: unknown id returns 404", async () => {
    const res = await api(`auth0|${crypto.randomUUID()}`, "GET", `/wallets/${crypto.randomUUID()}`);
    expect(res.status).toBe(404);
  });

  it("WALLETS-GET-004: other user's wallet returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const id = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;

    const res = await api(other, "GET", `/wallets/${id}`);

    expect(res.status).toBe(404);
  });

  it("WALLETS-GET-005: balance accurately reflects multiple transactions", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/transactions", { walletId: id, amount: 50, type: "Income", date: "2025-01-01", note: "Pay", categoryId: incomeCategoryId });
    await api(user, "POST", "/transactions", { walletId: id, amount: 30, type: "Expense", date: "2025-01-02", note: "Lunch", categoryId: expenseCategoryId });
    await api(user, "POST", "/transactions", { walletId: id, amount: 20, type: "Income", date: "2025-01-03", note: "Bonus", categoryId: incomeCategoryId });

    const res = await api(user, "GET", `/wallets/${id}`);

    expect(res.status).toBe(200);
    expect(res.body.balance).toBe(140); // 100 + 50 - 30 + 20
  });
});
