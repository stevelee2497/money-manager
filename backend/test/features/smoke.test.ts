import { describe, expect, it } from "vitest";
import { api } from "../helpers";

describe("smoke", () => {
  it("rejects anonymous requests", async () => {
    expect((await api(null, "GET", "/wallets")).status).toBe(401);
  });

  it("creates a wallet and computes its balance", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletId = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 100, currency: "USD" })).body.id;
    const categoryId = (await api(user, "POST", "/categories", { name: "Food", type: "Expense" })).body.id;
    await api(user, "POST", "/transactions", { walletId, categoryId, amount: 30, type: "Expense", date: "2025-01-15" });
    const res = await api(user, "GET", `/wallets/${walletId}`);
    expect(res.status).toBe(200);
    expect(res.body.balance).toBe(70);
  });
});
