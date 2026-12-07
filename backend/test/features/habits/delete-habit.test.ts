import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("DeleteHabit", () => {
  it("HABITS-DELETE-001: missing token returns 401", async () => {
    const res = await api(null, "DELETE", `/habits/${crypto.randomUUID()}`);
    expect(res.status).toBe(401);
  });

  it("HABITS-DELETE-002: deletes the habit and its logs", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/habits", { name: "Water" })).body.id;
    await api(user, "POST", `/habits/${id}/logs`, { date: "2026-01-15" });
    const res = await api(user, "DELETE", `/habits/${id}`);
    const list = await api(user, "GET", "/habits?date=2026-01-15");
    expect(res.status).toBe(200);
    expect(list.body).toEqual([]);
  });

  it("HABITS-DELETE-003: other user's habit returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const id = (await api(owner, "POST", "/habits", { name: "Water" })).body.id;
    const res = await api(other, "DELETE", `/habits/${id}`);
    expect(res.status).toBe(404);
  });
});
