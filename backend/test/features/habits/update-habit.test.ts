import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("UpdateHabit", () => {
  it("HABITS-UPDATE-001: missing token returns 401", async () => {
    const res = await api(null, "PATCH", `/habits/${crypto.randomUUID()}`, { name: "Water" });
    expect(res.status).toBe(401);
  });

  it("HABITS-UPDATE-002: updates name and keeps the icon when omitted", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/habits", { name: "Water", icon: "💧" })).body.id;
    const res = await api(user, "PATCH", `/habits/${id}`, { name: "Drink water" });
    const list = await api(user, "GET", "/habits?date=2026-01-15");
    expect(res.status).toBe(200);
    expect(list.body[0]).toMatchObject({ name: "Drink water", icon: "💧" });
  });

  it("HABITS-UPDATE-003: empty name returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/habits", { name: "Water" })).body.id;
    const res = await api(user, "PATCH", `/habits/${id}`, { name: "  " });
    expect(res.status).toBe(400);
  });

  it("HABITS-UPDATE-004: other user's habit returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const id = (await api(owner, "POST", "/habits", { name: "Water" })).body.id;
    const res = await api(other, "PATCH", `/habits/${id}`, { name: "Hacked" });
    expect(res.status).toBe(404);
  });
});
