import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("UpdateTransfer", () => {
  it("TRANSFER-UPDATE-001: without token return 401", async () => {
    const res = await api(null, "PATCH", `/transfers/${crypto.randomUUID()}`, {});
    expect(res.status).toBe(401);
  });

  it("TRANSFER-UPDATE-002: updates both legs and balances", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const toId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const thirdId = (await api(user, "POST", "/wallets", { name: "Third", initialBalance: 10, currency: "USD" })).body.id;
    const transferId = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 30, date: "2025-04-16", note: "Before" })).body.id;
    const res = await api(user, "PATCH", `/transfers/${transferId}`, { fromWalletId: fromId, toWalletId: thirdId, amount: 40, date: "2025-04-17", note: "After" });
    expect(res.status).toBe(200);
    expect((await api(user, "GET", `/wallets/${fromId}`)).body.balance).toBe(60);
    expect((await api(user, "GET", `/wallets/${toId}`)).body.balance).toBe(50);
    expect((await api(user, "GET", `/wallets/${thirdId}`)).body.balance).toBe(50);
    const txns = await api(user, "GET", `/transactions?walletIds=${thirdId}&limit=100`);
    expect(txns.body.items[0]).toMatchObject({ amount: 40, date: "2025-04-17", note: "After", isTransfer: true, transferId, fromWalletId: fromId, toWalletId: thirdId });
  });

  it("TRANSFER-UPDATE-003: same source and destination return 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const toId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const transferId = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 30, date: "2025-04-16" })).body.id;
    const res = await api(user, "PATCH", `/transfers/${transferId}`, { fromWalletId: fromId, toWalletId: fromId, amount: 30, date: "2025-04-16" });
    expect(res.status).toBe(400);
  });

  it("TRANSFER-UPDATE-004: other user's transfer return 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const fromId = (await api(owner, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const toId = (await api(owner, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const transferId = (await api(owner, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 30, date: "2025-04-16" })).body.id;
    const res = await api(other, "PATCH", `/transfers/${transferId}`, { fromWalletId: fromId, toWalletId: toId, amount: 5, date: "2025-04-16" });
    expect(res.status).toBe(404);
  });
});
