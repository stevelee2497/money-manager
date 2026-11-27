import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("GetCategories", () => {
  it("CATS-GET-001: without token returns 401", async () => {
    const res = await api(null, "GET", "/categories");
    expect(res.status).toBe(401);
  });

  it("CATS-GET-002: returns system and user categories", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const customId = (await api(user, "POST", "/categories", { name: "Category", type: "Expense", icon: "🏷️" })).body.id;
    const res = await api(user, "GET", "/categories");
    expect(res.status).toBe(200);
    expect(res.body.some((x: any) => x.id === customId && !x.isSystem)).toBe(true);
    expect(res.body.some((x: any) => x.isSystem)).toBe(true);
  });

  it("CATS-GET-003: multiple users exclude others' categories", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const ownId = (await api(owner, "POST", "/categories", { name: "Own", type: "Income", icon: "🏷️" })).body.id;
    const otherId = (await api(other, "POST", "/categories", { name: "Other", type: "Expense", icon: "🏷️" })).body.id;
    const res = await api(owner, "GET", "/categories");
    expect(res.status).toBe(200);
    expect(res.body.some((x: any) => x.id === ownId)).toBe(true);
    expect(res.body.some((x: any) => x.id === otherId)).toBe(false);
  });

  it("CATS-GET-004: income filter returns only income categories", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    await api(user, "POST", "/categories", { name: "Salary Bonus", type: "Income", icon: "🏷️" });
    await api(user, "POST", "/categories", { name: "Groceries", type: "Expense", icon: "🏷️" });
    const res = await api(user, "GET", "/categories?type=Income");
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((x: any) => x.type === "Income")).toBe(true);
  });

  it("CATS-GET-005: expense filter returns only expense categories", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    await api(user, "POST", "/categories", { name: "Salary Bonus", type: "Income", icon: "🏷️" });
    await api(user, "POST", "/categories", { name: "Groceries", type: "Expense", icon: "🏷️" });
    const res = await api(user, "GET", "/categories?type=Expense");
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((x: any) => x.type === "Expense")).toBe(true);
  });
});
