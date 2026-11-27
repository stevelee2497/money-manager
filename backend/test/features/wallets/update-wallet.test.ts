import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("UpdateWallet", () => {
  it("WALLETS-UPDATE-001: without token returns 401", async () => {
    const res = await api(null, "PATCH", `/wallets/${crypto.randomUUID()}`, { name: "Updated", icon: "🏦" });
    expect(res.status).toBe(401);
  });

  it("WALLETS-UPDATE-002: valid data returns 200", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;
    const updatedName = "Updated";

    const res = await api(user, "PATCH", `/wallets/${id}`, { name: updatedName, icon: "🏦" });

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    const wallet = await api(user, "GET", `/wallets/${id}`);
    expect(wallet.body.name).toBe(updatedName);
    expect(wallet.body.icon).toBe("🏦");
  });

  it("WALLETS-UPDATE-003: only icon returns 200 and keeps name", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const originalName = "Main";
    const id = (await api(user, "POST", "/wallets", { name: originalName, initialBalance: 0, currency: "USD", icon: "💳" })).body.id;

    const res = await api(user, "PATCH", `/wallets/${id}`, { icon: "🏦" });

    expect(res.status).toBe(200);
    const wallet = await api(user, "GET", `/wallets/${id}`);
    expect(wallet.body.name).toBe(originalName);
    expect(wallet.body.icon).toBe("🏦");
  });

  it("WALLETS-UPDATE-004: other user's wallet returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const id = (await api(owner, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;

    const res = await api(other, "PATCH", `/wallets/${id}`, { name: "Hacked", icon: "🚫" });

    expect(res.status).toBe(404);
  });

  it("WALLETS-UPDATE-005: unknown id returns 404", async () => {
    const res = await api(`auth0|${crypto.randomUUID()}`, "PATCH", `/wallets/${crypto.randomUUID()}`, { name: "Unknown", icon: "🏦" });
    expect(res.status).toBe(404);
  });

  it("WALLETS-UPDATE-006: computed balance remains unchanged", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 100, currency: "USD", icon: "💳" })).body.id;
    const incomeCategoryId = (await api(user, "POST", "/categories", { name: "Salary", type: "Income" })).body.id;
    await api(user, "POST", "/transactions", { walletId: id, amount: 25, type: "Income", date: "2025-01-13", note: "Pay", categoryId: incomeCategoryId });
    const before = await api(user, "GET", `/wallets/${id}`);

    const update = await api(user, "PATCH", `/wallets/${id}`, { name: "Renamed", icon: "🏦" });

    expect(update.status).toBe(200);
    const after = await api(user, "GET", `/wallets/${id}`);
    expect(after.body.balance).toBe(before.body.balance);
    expect(after.body.balance).toBe(125);
  });

  it("WALLETS-UPDATE-007: null icon keeps existing value", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const newName = "Renamed";
    const id = (await api(user, "POST", "/wallets", { name: "Main", initialBalance: 0, currency: "USD", icon: "💳" })).body.id;

    const res = await api(user, "PATCH", `/wallets/${id}`, { name: newName, icon: null });

    expect(res.status).toBe(200);
    const wallet = await api(user, "GET", `/wallets/${id}`);
    expect(wallet.body.name).toBe(newName);
    expect(wallet.body.icon).toBe("💳");
  });

  it("WALLETS-UPDATE-008: empty id returns 400", async () => {
    const res = await api(`auth0|${crypto.randomUUID()}`, "PATCH", `/wallets/00000000-0000-0000-0000-000000000000`, { name: "Test" });
    expect(res.status).toBe(400);
  });
});
