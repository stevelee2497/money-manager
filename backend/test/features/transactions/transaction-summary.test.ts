import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("TransactionSummary", () => {
  it("TXN-SUMMARY-001: missing token returns 401", async () => {
    const res = await api(null, "GET", "/transactions/summary");
    expect(res.status).toBe(401);
  });

  it("TXN-SUMMARY-002: period returns total income and expense", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId: incomeCategoryId, amount: 100, type: "Income", date: "2025-03-01", note: "Bonus" });
    await api(user, "POST", "/transactions", { walletId, categoryId: expenseCategoryId, amount: 40, type: "Expense", date: "2025-03-02", note: "Lunch" });
    const res = await api(user, "GET", "/transactions/summary?dateFrom=2025-03-01&dateTo=2025-03-31");
    expect(res.status).toBe(200);
    expect(res.body.totalIncome).toBe(100);
    expect(res.body.totalExpense).toBe(40);
  });

  it("TXN-SUMMARY-003: calculates net balance (income minus expense)", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId: incomeCategoryId, amount: 100, type: "Income", date: "2025-03-03", note: "Bonus" });
    await api(user, "POST", "/transactions", { walletId, categoryId: expenseCategoryId, amount: 40, type: "Expense", date: "2025-03-04", note: "Lunch" });
    const res = await api(user, "GET", "/transactions/summary?dateFrom=2025-03-01&dateTo=2025-03-31");
    expect(res.status).toBe(200);
    expect(res.body.netBalance).toBe(60);
  });

  it("TXN-SUMMARY-004: wallet filter returns only specified wallet totals", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const firstWallet = (await api(user, "POST", "/wallets", { name: "First", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const secondWallet = (await api(user, "POST", "/wallets", { name: "Second", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/transactions", { walletId: firstWallet, categoryId: incomeCategoryId, amount: 100, type: "Income", date: "2025-03-05", note: "Bonus" });
    await api(user, "POST", "/transactions", { walletId: secondWallet, categoryId: expenseCategoryId, amount: 40, type: "Expense", date: "2025-03-05", note: "Lunch" });
    const res = await api(user, "GET", `/transactions/summary?walletIds=${firstWallet}`);
    expect(res.status).toBe(200);
    expect(res.body.totalIncome).toBe(100);
    expect(res.body.totalExpense).toBe(0);
    expect(res.body.netBalance).toBe(100);
  });

  it("TXN-SUMMARY-005: date range returns transactions within the specified range", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId: incomeCategoryId, amount: 10, type: "Income", date: "2025-02-28", note: "Before" });
    await api(user, "POST", "/transactions", { walletId, categoryId: incomeCategoryId, amount: 30, type: "Income", date: "2025-03-10", note: "In range" });
    await api(user, "POST", "/transactions", { walletId, categoryId: expenseCategoryId, amount: 20, type: "Expense", date: "2025-04-01", note: "After" });
    const res = await api(user, "GET", "/transactions/summary?dateFrom=2025-03-01&dateTo=2025-03-31");
    expect(res.status).toBe(200);
    expect(res.body.totalIncome).toBe(30);
    expect(res.body.totalExpense).toBe(0);
  });

  it("TXN-SUMMARY-006: by category returns grouped totals", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const salaryCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const foodCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense", icon: "🍔" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId: salaryCategoryId, amount: 120, type: "Income", date: "2025-03-11", note: "Salary" });
    await api(user, "POST", "/transactions", { walletId, categoryId: foodCategoryId, amount: 35, type: "Expense", date: "2025-03-12", note: "Lunch" });
    await api(user, "POST", "/transactions", { walletId, categoryId: foodCategoryId, amount: 15, type: "Expense", date: "2025-03-13", note: "Dinner" });
    const res = await api(user, "GET", "/transactions/summary?dateFrom=2025-03-01&dateTo=2025-03-31");
    expect(res.status).toBe(200);
    expect(res.body.byCategory.some((x: any) => x.categoryId === salaryCategoryId && x.total === 120 && x.type === "Income")).toBe(true);
    expect(res.body.byCategory.some((x: any) => x.categoryId === foodCategoryId && x.total === 50 && x.type === "Expense")).toBe(true);
  });

  it("TXN-SUMMARY-007: multiple users isolates each user's transactions", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const ownerWallet = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const otherWallet = (await api(other, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const ownerCategoryId = (await api(owner, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const otherCategoryId = (await api(other, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    await api(owner, "POST", "/transactions", { walletId: ownerWallet, categoryId: ownerCategoryId, amount: 75, type: "Income", date: "2025-03-14", note: "Owner bonus" });
    await api(other, "POST", "/transactions", { walletId: otherWallet, categoryId: otherCategoryId, amount: 200, type: "Income", date: "2025-03-14", note: "Other bonus" });
    const res = await api(owner, "GET", "/transactions/summary?dateFrom=2025-03-01&dateTo=2025-03-31");
    expect(res.status).toBe(200);
    expect(res.body.totalIncome).toBe(75);
    expect(res.body.totalExpense).toBe(0);
  });

  // Extra (not in .NET): the API now takes repeated `walletIds` (specs/prd-002-api.md, design decisions).
  it("TXN-SUMMARY-008: multiple wallet ids filter sums only the specified wallets", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletA = (await api(user, "POST", "/wallets", { name: "Wallet A", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const walletB = (await api(user, "POST", "/wallets", { name: "Wallet B", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const walletC = (await api(user, "POST", "/wallets", { name: "Wallet C", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/transactions", { walletId: walletA, categoryId: incomeCategoryId, amount: 100, type: "Income", date: "2025-03-05", note: "A" });
    await api(user, "POST", "/transactions", { walletId: walletB, categoryId: expenseCategoryId, amount: 40, type: "Expense", date: "2025-03-05", note: "B" });
    await api(user, "POST", "/transactions", { walletId: walletC, categoryId: incomeCategoryId, amount: 999, type: "Income", date: "2025-03-05", note: "C" });
    const res = await api(user, "GET", `/transactions/summary?walletIds=${walletA}&walletIds=${walletB}`);
    expect(res.status).toBe(200);
    expect(res.body.totalIncome).toBe(100);
    expect(res.body.totalExpense).toBe(40);
    expect(res.body.netBalance).toBe(60);
  });

  // Extra (not in .NET test suite): specs/prd-002-api.md says the summary leaves transfers out.
  it("TXN-SUMMARY-009: transfers are excluded from totals", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletA = (await api(user, "POST", "/wallets", { name: "Wallet A", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const walletB = (await api(user, "POST", "/wallets", { name: "Wallet B", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    await api(user, "POST", "/transactions", { walletId: walletA, categoryId, amount: 10, type: "Income", date: "2025-03-05", note: "Bonus" });
    await api(user, "POST", "/transfers", { fromWalletId: walletA, toWalletId: walletB, amount: 30, date: "2025-03-06" });
    const res = await api(user, "GET", "/transactions/summary");
    expect(res.status).toBe(200);
    expect(res.body.totalIncome).toBe(10);
    expect(res.body.totalExpense).toBe(0);
  });
});
