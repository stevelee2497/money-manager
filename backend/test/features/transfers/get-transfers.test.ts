import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("GetTransfers", () => {
  it("TRANSFER-GET-001: missing token returns 401", async () => {
    const res = await api(null, "GET", "/transfers");
    expect(res.status).toBe(401);
  });

  it("TRANSFER-GET-002: owned transfers return 200", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const toId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const transferId = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 15, date: "2025-04-11", note: "Transfer" })).body.id;
    const res = await api(user, "GET", "/transfers?limit=20");
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === transferId)).toBe(true);
    expect(res.body.total).toBe(1);
  });

  it("TRANSFER-GET-003: returns complete transfer details", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const toId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const note = "Transfer";
    const transferId = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 20, date: "2025-04-12", note })).body.id;
    const res = await api(user, "GET", "/transfers?limit=20");
    expect(res.status).toBe(200);
    const items = res.body.items.filter((x: any) => x.id === transferId);
    expect(items).toHaveLength(1);
    expect(items[0].fromWalletId).toBe(fromId);
    expect(items[0].toWalletId).toBe(toId);
    expect(items[0].amount).toBe(20);
    expect(items[0].date).toBe("2025-04-12");
    expect(items[0].note).toBe(note);
  });

  it("TRANSFER-GET-004: multiple users returns only user's transfers", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const ownerFrom = (await api(owner, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const ownerTo = (await api(owner, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const otherFrom = (await api(other, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const otherTo = (await api(other, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const ownTransfer = (await api(owner, "POST", "/transfers", { fromWalletId: ownerFrom, toWalletId: ownerTo, amount: 15, date: "2025-04-13", note: "Own" })).body.id;
    const otherTransfer = (await api(other, "POST", "/transfers", { fromWalletId: otherFrom, toWalletId: otherTo, amount: 20, date: "2025-04-13", note: "Other" })).body.id;
    const res = await api(owner, "GET", "/transfers?limit=20");
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === ownTransfer)).toBe(true);
    expect(res.body.items.some((x: any) => x.id === otherTransfer)).toBe(false);
  });

  it("TRANSFER-GET-005: wallet filter returns matching transfers", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const walletA = (await api(user, "POST", "/wallets", { name: "A", initialBalance: 100, currency: "USD" })).body.id;
    const walletB = (await api(user, "POST", "/wallets", { name: "B", initialBalance: 100, currency: "USD" })).body.id;
    const walletC = (await api(user, "POST", "/wallets", { name: "C", initialBalance: 100, currency: "USD" })).body.id;
    const matching = (await api(user, "POST", "/transfers", { fromWalletId: walletA, toWalletId: walletB, amount: 10, date: "2025-04-14", note: "Matching" })).body.id;
    const nonMatching = (await api(user, "POST", "/transfers", { fromWalletId: walletB, toWalletId: walletC, amount: 12, date: "2025-04-15", note: "NonMatching" })).body.id;
    const res = await api(user, "GET", `/transfers?walletId=${walletA}&limit=20`);
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === matching)).toBe(true);
    expect(res.body.items.some((x: any) => x.id === nonMatching)).toBe(false);
  });

  it("TRANSFER-GET-006: date range returns transfers within range", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const toId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    const before = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 10, date: "2025-04-01", note: "Before" })).body.id;
    const inRange = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 15, date: "2025-04-15", note: "InRange" })).body.id;
    const after = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 20, date: "2025-05-01", note: "After" })).body.id;
    const res = await api(user, "GET", "/transfers?dateFrom=2025-04-10&dateTo=2025-04-20&limit=20");
    expect(res.status).toBe(200);
    expect(res.body.items.some((x: any) => x.id === inRange)).toBe(true);
    expect(res.body.items.some((x: any) => x.id === before || x.id === after)).toBe(false);
  });

  it("TRANSFER-GET-007: pagination returns correct subset", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const fromId = (await api(user, "POST", "/wallets", { name: "From", initialBalance: 100, currency: "USD" })).body.id;
    const toId = (await api(user, "POST", "/wallets", { name: "To", initialBalance: 50, currency: "USD" })).body.id;
    await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 10, date: "2025-04-01", note: "First" });
    const second = (await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 20, date: "2025-04-02", note: "Second" })).body.id;
    await api(user, "POST", "/transfers", { fromWalletId: fromId, toWalletId: toId, amount: 30, date: "2025-04-03", note: "Third" });
    const res = await api(user, "GET", "/transfers?page=2&limit=1");
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].id).toBe(second);
  });

  it("TRANSFER-GET-008: no transfers returns empty list", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "GET", "/transfers?limit=20");
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(0);
    expect(res.body.total).toBe(0);
  });
});
