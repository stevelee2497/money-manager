import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("ReorderHabits", () => {
  it("HABITS-REORDER-001: missing token returns 401", async () => {
    const res = await api(null, "PUT", "/habits/order", { ids: [] });
    expect(res.status).toBe(401);
  });

  it("HABITS-REORDER-002: saves the order and new habits go last", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const a = (await api(user, "POST", "/habits", { name: "Water" })).body.id;
    const b = (await api(user, "POST", "/habits", { name: "Run" })).body.id;
    const res = await api(user, "PUT", "/habits/order", { ids: [b, a] });
    await api(user, "POST", "/habits", { name: "Read" });
    const list = await api(user, "GET", "/habits?date=2026-01-15");
    expect(res.status).toBe(200);
    expect(list.body.map((h: { name: string }) => h.name)).toEqual(["Run", "Water", "Read"]);
  });

  it("HABITS-REORDER-003: missing or duplicate ids return 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const a = (await api(user, "POST", "/habits", { name: "Water" })).body.id;
    await api(user, "POST", "/habits", { name: "Run" });
    const missing = await api(user, "PUT", "/habits/order", { ids: [a] });
    const duplicate = await api(user, "PUT", "/habits/order", { ids: [a, a] });
    const nil = await api(user, "PUT", "/habits/order", { ids: ["00000000-0000-0000-0000-000000000000", a] });
    expect(missing.status).toBe(400);
    expect(duplicate.status).toBe(400);
    expect(nil.status).toBe(400);
  });

  it("HABITS-REORDER-004: other user's habit returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const id = (await api(owner, "POST", "/habits", { name: "Water" })).body.id;
    const res = await api(other, "PUT", "/habits/order", { ids: [id] });
    expect(res.status).toBe(404);
  });
});
