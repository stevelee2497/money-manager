import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("UpdateTransaction", () => {
  it("TXN-UPDATE-001: no token returns 401", async () => {
    const res = await api(null, "PATCH", `/transactions/${crypto.randomUUID()}`, { amount: 50, type: "Income", date: "2025-01-22", categoryId: crypto.randomUUID() });
    expect(res.status).toBe(401);
  });

  it("TXN-UPDATE-002: valid data returns 200", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const originalCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const updatedCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const id = (await api(user, "POST", "/transactions", { walletId, categoryId: originalCategoryId, amount: 20, type: "Income", date: "2025-01-23", note: "Original note" })).body.id;
    const res = await api(user, "PATCH", `/transactions/${id}`, { amount: 55, type: "Expense", date: "2025-02-02", note: "Updated note", categoryId: updatedCategoryId });
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    const updated = (await api(user, "GET", `/transactions/${id}`)).body;
    expect(updated.amount).toBe(55);
    expect(updated.type).toBe("Expense");
    expect(updated.date).toBe("2025-02-02");
    expect(updated.note).toBe("Updated note");
    expect(updated.categoryId).toBe(updatedCategoryId);
  });

  it("TXN-UPDATE-003: amount change recomputes wallet balance", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const id = (await api(user, "POST", "/transactions", { walletId, categoryId, amount: 10, type: "Income", date: "2025-01-24", note: "Bonus" })).body.id;
    const res = await api(user, "PATCH", `/transactions/${id}`, { amount: 40, type: "Income", date: "2025-01-24", note: "Adjusted", categoryId });
    expect(res.status).toBe(200);
    expect((await api(user, "GET", `/wallets/${walletId}`)).body.balance).toBe(140);
  });

  it("TXN-UPDATE-004: type change recomputes wallet balance", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const id = (await api(user, "POST", "/transactions", { walletId, categoryId: incomeCategoryId, amount: 30, type: "Income", date: "2025-01-25", note: "Bonus" })).body.id;
    const res = await api(user, "PATCH", `/transactions/${id}`, { amount: 30, type: "Expense", date: "2025-01-25", note: "Converted to expense", categoryId: expenseCategoryId });
    expect(res.status).toBe(200);
    expect((await api(user, "GET", `/wallets/${walletId}`)).body.balance).toBe(70);
  });

  it("TXN-UPDATE-005: zero or negative amount returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const id = (await api(user, "POST", "/transactions", { walletId, categoryId, amount: 30, type: "Income", date: "2025-01-26", note: "Bonus" })).body.id;
    const zero = await api(user, "PATCH", `/transactions/${id}`, { amount: 0, type: "Income", date: "2025-01-26", note: "Zero", categoryId });
    const negative = await api(user, "PATCH", `/transactions/${id}`, { amount: -5, type: "Income", date: "2025-01-26", note: "Negative", categoryId });
    expect(zero.status).toBe(400);
    expect(negative.status).toBe(400);
  });

  it("TXN-UPDATE-006: unknown id returns 404", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const res = await api(user, "PATCH", `/transactions/${crypto.randomUUID()}`, { amount: 30, type: "Income", date: "2025-01-27", categoryId });
    expect(res.status).toBe(404);
  });

  it("TXN-UPDATE-007: other user's transaction returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD" })).body.id;
    const ownerCategoryId = (await api(owner, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const id = (await api(owner, "POST", "/transactions", { walletId, categoryId: ownerCategoryId, amount: 20, type: "Income", date: "2025-01-28", note: "Bonus" })).body.id;
    const otherCategoryId = (await api(other, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const res = await api(other, "PATCH", `/transactions/${id}`, { amount: 50, type: "Income", date: "2025-01-28", categoryId: otherCategoryId });
    expect(res.status).toBe(404);
  });

  it("TXN-UPDATE-008: transfer transaction returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromWalletId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const toWalletId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD", icon: "💳" })).body.id;
    await api(user, "POST", "/transfers", { fromWalletId, toWalletId, amount: 30, date: "2025-01-29", note: "Move" });
    const list = await api(user, "GET", `/transactions?walletIds=${fromWalletId}&limit=100`);
    const transfers = list.body.items.filter((x: any) => x.isTransfer);
    expect(transfers).toHaveLength(1);
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const res = await api(user, "PATCH", `/transactions/${transfers[0].id}`, { amount: 35, type: "Expense", date: "2025-01-29", note: "Updated transfer", categoryId: expenseCategoryId });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain("Transfer transactions cannot be edited directly");
  });

  it("TXN-UPDATE-009: wallet id moves transaction and recalculates balances", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletA = (await api(user, "POST", "/wallets", { name: "Wallet A", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const walletB = (await api(user, "POST", "/wallets", { name: "Wallet B", initialBalance: 50, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const id = (await api(user, "POST", "/transactions", { walletId: walletA, categoryId, amount: 30, type: "Income", date: "2025-03-01", note: "Bonus" })).body.id;
    const res = await api(user, "PATCH", `/transactions/${id}`, { walletId: walletB });
    expect(res.status).toBe(200);
    expect((await api(user, "GET", `/wallets/${walletA}`)).body.balance).toBe(100);
    expect((await api(user, "GET", `/wallets/${walletB}`)).body.balance).toBe(80);
    expect((await api(user, "GET", `/transactions/${id}`)).body.walletId).toBe(walletB);
  });

  it("TXN-UPDATE-010: invalid wallet id returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const id = (await api(user, "POST", "/transactions", { walletId, categoryId, amount: 20, type: "Income", date: "2025-03-02", note: "Bonus" })).body.id;
    const res = await api(user, "PATCH", `/transactions/${id}`, { walletId: crypto.randomUUID() });
    expect(res.status).toBe(400);
  });

  it("TXN-UPDATE-011: other user's wallet id returns 400", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const ownerWalletId = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const otherWalletId = (await api(other, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(owner, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const id = (await api(owner, "POST", "/transactions", { walletId: ownerWalletId, categoryId, amount: 20, type: "Income", date: "2025-03-03", note: "Bonus" })).body.id;
    const res = await api(owner, "PATCH", `/transactions/${id}`, { walletId: otherWalletId });
    expect(res.status).toBe(400);
  });

  it("TXN-UPDATE-012: empty id returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "PATCH", "/transactions/00000000-0000-0000-0000-000000000000", { amount: 10 });
    expect(res.status).toBe(400);
  });
});
