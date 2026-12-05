import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("TransactionSuggestions", () => {
  it("TXN-SUGGEST-001: missing token returns 401", async () => {
    const res = await api(null, "GET", "/transactions/suggestions");
    expect(res.status).toBe(401);
  });

  it("TXN-SUGGEST-002: ranks by count then latest date and returns at most 3", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const food = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const add = (amount: number, date: string, note: string) => api(user, "POST", "/transactions", { walletId, categoryId: food, amount, type: "Expense", date, note });
    for (const date of ["2025-01-01", "2025-01-02", "2025-01-03"]) await add(5, date, "Coffee");
    for (const date of ["2025-01-01", "2025-02-01"]) await add(10, date, "Lunch");
    for (const date of ["2025-01-01", "2025-03-01"]) await add(20, date, "Dinner");
    for (const date of ["2025-01-01", "2025-01-05"]) await add(30, date, "Snack");
    const res = await api(user, "GET", "/transactions/suggestions");
    expect(res.status).toBe(200);
    expect(res.body.map((s: { note: string }) => s.note)).toEqual(["Coffee", "Dinner", "Lunch"]);
    expect(res.body[0]).toEqual({ categoryId: food, note: "Coffee", amount: 5, count: 3 });
  });

  it("TXN-SUGGEST-003: single occurrences and transfers are excluded", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromWalletId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const toWalletId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const food = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/transactions", { walletId: fromWalletId, categoryId: food, amount: 5, type: "Expense", date: "2025-01-01", note: "Once" });
    await api(user, "POST", "/transfers", { fromWalletId, toWalletId, amount: 10, date: "2025-01-01", note: "Move" });
    await api(user, "POST", "/transfers", { fromWalletId, toWalletId, amount: 10, date: "2025-01-02", note: "Move" });
    const res = await api(user, "GET", "/transactions/suggestions");
    expect(res.body).toEqual([]);
  });

  it("TXN-SUGGEST-004: notes are case-sensitive and a null note is its own group", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const food = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const add = (note?: string) => api(user, "POST", "/transactions", { walletId, categoryId: food, amount: 5, type: "Expense", date: "2025-01-01", note });
    await add("Coffee");
    await add("coffee");
    await add();
    await add();
    const res = await api(user, "GET", "/transactions/suggestions");
    expect(res.body).toEqual([{ categoryId: food, amount: 5, count: 2 }]);
  });

  it("TXN-SUGGEST-005: other users' transactions never appear", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const food = (await api(owner, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    for (const date of ["2025-01-01", "2025-01-02"]) await api(owner, "POST", "/transactions", { walletId, categoryId: food, amount: 5, type: "Expense", date, note: "Coffee" });
    const res = await api(other, "GET", "/transactions/suggestions");
    expect(res.body).toEqual([]);
  });
});
