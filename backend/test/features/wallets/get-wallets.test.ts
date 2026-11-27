import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

type WalletDto = { id: string; currency: string; icon?: string };

describe("GetWallets", () => {
  it("WALLETS-GET-ALL-001: without token returns 401", async () => {
    const res = await api(null, "GET", "/wallets");
    expect(res.status).toBe(401);
  });

  it("WALLETS-GET-ALL-002: owned wallets return 200", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const first = (await api(user, "POST", "/wallets", { name: "Cash", initialBalance: 50, currency: "USD", icon: "💳" })).body.id;
    const second = (await api(user, "POST", "/wallets", { name: "Bank", initialBalance: 75, currency: "USD", icon: "🏦" })).body.id;

    const res = await api(user, "GET", "/wallets");

    expect(res.status).toBe(200);
    const ids = res.body.wallets.map((w: WalletDto) => w.id);
    expect(ids).toContain(first);
    expect(ids).toContain(second);
  });

  it("WALLETS-GET-ALL-003: multiple users returns only current user's wallets", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const own = (await api(owner, "POST", "/wallets", { name: "Own", initialBalance: 10, currency: "USD", icon: "💳" })).body.id;
    const foreign = (await api(other, "POST", "/wallets", { name: "Other", initialBalance: 20, currency: "USD", icon: "💳" })).body.id;

    const res = await api(owner, "GET", "/wallets");

    expect(res.status).toBe(200);
    const ids = res.body.wallets.map((w: WalletDto) => w.id);
    expect(ids).toContain(own);
    expect(ids).not.toContain(foreign);
  });

  it("WALLETS-GET-ALL-004: balances returns correct total balance", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const first = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const second = (await api(user, "POST", "/wallets", { name: "Savings", initialBalance: 50, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    const expenseCategoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/transactions", { walletId: first, amount: 25, type: "Income", date: "2025-01-10", note: "Pay", categoryId: incomeCategoryId });
    await api(user, "POST", "/transactions", { walletId: second, amount: 10, type: "Expense", date: "2025-01-11", note: "Lunch", categoryId: expenseCategoryId });

    const res = await api(user, "GET", "/wallets");

    expect(res.status).toBe(200);
    expect(res.body.totalBalance).toBe(165);
  });

  it("WALLETS-GET-ALL-005: no wallets returns empty list", async () => {
    const res = await api(`auth0|${crypto.randomUUID()}`, "GET", "/wallets");

    expect(res.status).toBe(200);
    expect(res.body.wallets).toEqual([]);
    expect(res.body.totalBalance).toBe(0);
  });

  it("WALLETS-GET-ALL-006: returns wallet currency and icon", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "EUR", icon: "✈️" })).body.id;

    const res = await api(user, "GET", "/wallets");

    expect(res.status).toBe(200);
    const matches = res.body.wallets.filter((w: WalletDto) => w.id === id);
    expect(matches).toHaveLength(1);
    expect(matches[0].currency).toBe("EUR");
    expect(matches[0].icon).toBe("✈️");
  });
});
