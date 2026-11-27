import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("DeleteTransfer", () => {
  it("TRANSFER-DELETE-001: without token return 401", async () => {
    const res = await api(null, "DELETE", `/transfers/${crypto.randomUUID()}`);
    expect(res.status).toBe(401);
  });

  it("TRANSFER-DELETE-002: owned transfer removes linked transactions and restores balances", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const toId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const transferId = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 30, date: "2025-04-16", note: "Transfer" })).body.id;
    const res = await api(user, "DELETE", `/transfers/${transferId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect((await api(user, "GET", `/wallets/${fromId}`)).body.balance).toBe(100);
    expect((await api(user, "GET", `/wallets/${toId}`)).body.balance).toBe(50);
  });

  it("TRANSFER-DELETE-003: unknown id return 404", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "DELETE", `/transfers/${crypto.randomUUID()}`);
    expect(res.status).toBe(404);
  });

  it("TRANSFER-DELETE-004: other user's transfer return 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const fromId = (await api(owner, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const toId = (await api(owner, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const transferId = (await api(owner, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 10, date: "2025-04-17", note: "Transfer" })).body.id;
    const res = await api(other, "DELETE", `/transfers/${transferId}`);
    expect(res.status).toBe(404);
  });

  it("TRANSFER-DELETE-005: removes both linked transactions", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const toId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const transferId = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 25, date: "2025-04-18", note: "Transfer" })).body.id;
    const res = await api(user, "DELETE", `/transfers/${transferId}`);
    expect(res.status).toBe(200);
    const list = await api(user, "GET", "/transfers?limit=100");
    expect(list.body.items.some((x: any) => x.id === transferId)).toBe(false);
    const fromTxns = await api(user, "GET", `/transactions?walletIds=${fromId}&limit=100`);
    expect(fromTxns.body.items.some((x: any) => x.isTransfer)).toBe(false);
    const toTxns = await api(user, "GET", `/transactions?walletIds=${toId}&limit=100`);
    expect(toTxns.body.items.some((x: any) => x.isTransfer)).toBe(false);
  });

  it("TRANSFER-DELETE-006: does not affect other transfers", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const toId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const transfer1 = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 20, date: "2025-04-19", note: "First" })).body.id;
    const transfer2 = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 10, date: "2025-04-20", note: "Second" })).body.id;
    const res = await api(user, "DELETE", `/transfers/${transfer1}`);
    expect(res.status).toBe(200);
    const list = await api(user, "GET", "/transfers?limit=20");
    expect(list.body.items.some((x: any) => x.id === transfer2)).toBe(true);
    expect(list.body.items.some((x: any) => x.id === transfer1)).toBe(false);
  });
});
