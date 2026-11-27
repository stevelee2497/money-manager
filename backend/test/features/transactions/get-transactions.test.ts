import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("GetTransactions", () => {
  it("TXN-GET-ALL-001: missing token returns 401", async () => {
    const res = await api(null, "GET", "/transactions");
    expect(res.status).toBe(401);
  });

  it("TXN-GET-ALL-002: owned transactions return 200", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const id = (await api(user, "POST", "/transactions", { walletId, categoryId, amount: 20, type: "Income", date: "2025-01-10", note: "Bonus" })).body.id;
    const res = await api(user, "GET", "/transactions?limit=20");
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === id)).toBe(true);
    expect(res.body.total).toBe(1);
  });

  it("TXN-GET-ALL-003: multiple users returns only current user's transactions", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const ownerWalletId = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const otherWalletId = (await api(other, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const ownerCategoryId = (await api(owner, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const otherCategoryId = (await api(other, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const ownId = (await api(owner, "POST", "/transactions", { walletId: ownerWalletId, categoryId: ownerCategoryId, amount: 20, type: "Income", date: "2025-01-11", note: "Owner bonus" })).body.id;
    const otherId = (await api(other, "POST", "/transactions", { walletId: otherWalletId, categoryId: otherCategoryId, amount: 15, type: "Income", date: "2025-01-11", note: "Other bonus" })).body.id;
    const res = await api(owner, "GET", "/transactions?limit=20");
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === ownId)).toBe(true);
    expect(res.body.items.some((x: any) => x.id === otherId)).toBe(false);
  });

  it("TXN-GET-ALL-004: wallet filter returns matching transactions", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletA = (await api(user, "POST", "/wallets", { name: "Wallet A", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const walletB = (await api(user, "POST", "/wallets", { name: "Wallet B", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const idA = (await api(user, "POST", "/transactions", { walletId: walletA, categoryId, amount: 10, type: "Income", date: "2025-01-12", note: "A" })).body.id;
    await api(user, "POST", "/transactions", { walletId: walletB, categoryId, amount: 20, type: "Income", date: "2025-01-12", note: "B" });
    const res = await api(user, "GET", `/transactions?walletIds=${walletA}&limit=20`);
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === idA && x.walletId === walletA)).toBe(true);
  });

  it("TXN-GET-ALL-005: income type filter returns only income transactions", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId: incomeCategoryId, amount: 10, type: "Income", date: "2025-01-13", note: "Bonus" });
    await api(user, "POST", "/transactions", { walletId, categoryId: expenseCategoryId, amount: 5, type: "Expense", date: "2025-01-13", note: "Lunch" });
    const res = await api(user, "GET", "/transactions?type=Income&limit=20");
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items.every((x: any) => x.type === "Income")).toBe(true);
  });

  it("TXN-GET-ALL-006: expense type filter returns only expense transactions", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId: incomeCategoryId, amount: 10, type: "Income", date: "2025-01-14", note: "Bonus" });
    await api(user, "POST", "/transactions", { walletId, categoryId: expenseCategoryId, amount: 5, type: "Expense", date: "2025-01-14", note: "Lunch" });
    const res = await api(user, "GET", "/transactions?type=Expense&limit=20");
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items.every((x: any) => x.type === "Expense")).toBe(true);
  });

  it("TXN-GET-ALL-007: date range filter returns transactions within range", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId, amount: 10, type: "Income", date: "2025-01-01", note: "Before" });
    const inRangeId = (await api(user, "POST", "/transactions", { walletId, categoryId, amount: 15, type: "Income", date: "2025-01-15", note: "In range" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId, amount: 20, type: "Income", date: "2025-02-01", note: "After" });
    const res = await api(user, "GET", "/transactions?dateFrom=2025-01-10&dateTo=2025-01-20&limit=20");
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === inRangeId)).toBe(true);
  });

  it("TXN-GET-ALL-008: category filter returns matching transactions", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const firstCategory = (await api(user, "POST", "/categories", { name: "Food", type: "Expense", icon: "🏷️" })).body.id;
    const secondCategory = (await api(user, "POST", "/categories", { name: "Transport", type: "Expense", icon: "🏷️" })).body.id;
    const matchingId = (await api(user, "POST", "/transactions", { walletId, categoryId: firstCategory, amount: 10, type: "Expense", date: "2025-01-16", note: "Lunch" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId: secondCategory, amount: 5, type: "Expense", date: "2025-01-16", note: "Bus" });
    const res = await api(user, "GET", `/transactions?categoryIds=${firstCategory}&limit=20`);
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === matchingId && x.categoryId === firstCategory)).toBe(true);
  });

  it("TXN-GET-ALL-009: multiple category ids filter returns transactions in any of them", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const firstCategory = (await api(user, "POST", "/categories", { name: "Food", type: "Expense", icon: "🏷️" })).body.id;
    const secondCategory = (await api(user, "POST", "/categories", { name: "Transport", type: "Expense", icon: "🏷️" })).body.id;
    const thirdCategory = (await api(user, "POST", "/categories", { name: "Rent", type: "Expense", icon: "🏷️" })).body.id;
    const firstId = (await api(user, "POST", "/transactions", { walletId, categoryId: firstCategory, amount: 10, type: "Expense", date: "2025-01-16", note: "Lunch" })).body.id;
    const secondId = (await api(user, "POST", "/transactions", { walletId, categoryId: secondCategory, amount: 5, type: "Expense", date: "2025-01-16", note: "Bus" })).body.id;
    const excludedId = (await api(user, "POST", "/transactions", { walletId, categoryId: thirdCategory, amount: 7, type: "Expense", date: "2025-01-16", note: "Rent" })).body.id;
    const res = await api(user, "GET", `/transactions?categoryIds=${firstCategory}&categoryIds=${secondCategory}&limit=20`);
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === firstId)).toBe(true);
    expect(res.body.items.some((x: any) => x.id === secondId)).toBe(true);
    expect(res.body.items.some((x: any) => x.id === excludedId)).toBe(false);
  });

  it("TXN-GET-ALL-010: single wallet ids filter returns matching transactions", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletA = (await api(user, "POST", "/wallets", { name: "Wallet A", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const walletB = (await api(user, "POST", "/wallets", { name: "Wallet B", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const idA = (await api(user, "POST", "/transactions", { walletId: walletA, categoryId, amount: 10, type: "Income", date: "2025-02-01", note: "A" })).body.id;
    await api(user, "POST", "/transactions", { walletId: walletB, categoryId, amount: 20, type: "Income", date: "2025-02-01", note: "B" });
    const res = await api(user, "GET", `/transactions?walletIds=${walletA}&limit=20`);
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === idA && x.walletId === walletA)).toBe(true);
  });

  it("TXN-GET-ALL-011: multiple wallet ids filter returns transactions from all specified wallets", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletA = (await api(user, "POST", "/wallets", { name: "Wallet A", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const walletB = (await api(user, "POST", "/wallets", { name: "Wallet B", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const walletC = (await api(user, "POST", "/wallets", { name: "Wallet C", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const idA = (await api(user, "POST", "/transactions", { walletId: walletA, categoryId, amount: 10, type: "Income", date: "2025-02-02", note: "A" })).body.id;
    const idB = (await api(user, "POST", "/transactions", { walletId: walletB, categoryId, amount: 20, type: "Income", date: "2025-02-02", note: "B" })).body.id;
    await api(user, "POST", "/transactions", { walletId: walletC, categoryId, amount: 30, type: "Income", date: "2025-02-02", note: "C" });
    const res = await api(user, "GET", `/transactions?walletIds=${walletA}&walletIds=${walletB}&limit=20`);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.items.some((x: any) => x.id === idA && x.walletId === walletA)).toBe(true);
    expect(res.body.items.some((x: any) => x.id === idB && x.walletId === walletB)).toBe(true);
    expect(res.body.items.some((x: any) => x.walletId === walletC)).toBe(false);
  });

  it("TXN-GET-ALL-012: wallet ids filter combined with type filter returns matching transactions", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletA = (await api(user, "POST", "/wallets", { name: "Wallet A", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const walletB = (await api(user, "POST", "/wallets", { name: "Wallet B", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    const incomeId = (await api(user, "POST", "/transactions", { walletId: walletA, categoryId: incomeCategoryId, amount: 10, type: "Income", date: "2025-02-03", note: "Bonus" })).body.id;
    await api(user, "POST", "/transactions", { walletId: walletA, categoryId: expenseCategoryId, amount: 5, type: "Expense", date: "2025-02-03", note: "Lunch" });
    await api(user, "POST", "/transactions", { walletId: walletB, categoryId: incomeCategoryId, amount: 15, type: "Income", date: "2025-02-03", note: "Other bonus" });
    const res = await api(user, "GET", `/transactions?walletIds=${walletA}&type=Income&limit=20`);
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === incomeId)).toBe(true);
    expect(res.body.items.every((x: any) => x.walletId === walletA && x.type === "Income")).toBe(true);
  });

  it("TXN-GET-ALL-009: pagination returns correct subset", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId, amount: 10, type: "Income", date: "2025-01-01", note: "First" });
    const secondId = (await api(user, "POST", "/transactions", { walletId, categoryId, amount: 20, type: "Income", date: "2025-01-02", note: "Second" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId, amount: 30, type: "Income", date: "2025-01-03", note: "Third" });
    const res = await api(user, "GET", "/transactions?page=2&limit=1");
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].id).toBe(secondId);
  });

  it("TXN-GET-ALL-013: exclude=Transfer hides transfer transactions", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletA = (await api(user, "POST", "/wallets", { name: "Wallet A", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const walletB = (await api(user, "POST", "/wallets", { name: "Wallet B", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const txnId = (await api(user, "POST", "/transactions", { walletId: walletA, categoryId, amount: 50, type: "Income", date: "2025-03-01", note: "Bonus" })).body.id;
    await api(user, "POST", "/transfers", { fromWalletId: walletA, toWalletId: walletB, amount: 30, date: "2025-03-02" });
    const res = await api(user, "GET", "/transactions?limit=50&exclude=Transfer");
    expect(res.status).toBe(200);
    expect(res.body.items.every((t: any) => !t.isTransfer)).toBe(true);
    expect(res.body.items.some((t: any) => t.id === txnId)).toBe(true);
  });

  it("TXN-GET-ALL-014: without exclude flag includes transfer transactions", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletA = (await api(user, "POST", "/wallets", { name: "Wallet A", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const walletB = (await api(user, "POST", "/wallets", { name: "Wallet B", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    await api(user, "POST", "/transfers", { fromWalletId: walletA, toWalletId: walletB, amount: 40, date: "2025-04-01" });
    const res = await api(user, "GET", "/transactions?limit=50");
    expect(res.status).toBe(200);
    expect(res.body.items.some((t: any) => t.isTransfer)).toBe(true);
  });
});
