import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("LogHabit", () => {
  it("HABITS-LOG-001: missing token returns 401", async () => {
    const res = await api(null, "POST", `/habits/${crypto.randomUUID()}/logs`, { date: "2026-01-15" });
    expect(res.status).toBe(401);
  });

  it("HABITS-LOG-002: each log increases the count for that date", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/habits", { name: "Water" })).body.id;
    const first = await api(user, "POST", `/habits/${id}/logs`, { date: "2026-01-15" });
    const second = await api(user, "POST", `/habits/${id}/logs`, { date: "2026-01-15" });
    expect(first.body.todayCount).toBe(1);
    expect(second.body.todayCount).toBe(2);
  });

  it("HABITS-LOG-003: invalid date returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/habits", { name: "Water" })).body.id;
    const res = await api(user, "POST", `/habits/${id}/logs`, { date: "tomorrow" });
    expect(res.status).toBe(400);
  });

  it("HABITS-LOG-004: nil id returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "POST", "/habits/00000000-0000-0000-0000-000000000000/logs", { date: "2026-01-15" });
    expect(res.status).toBe(400);
  });

  it("HABITS-LOG-005: other user's habit returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const id = (await api(owner, "POST", "/habits", { name: "Water" })).body.id;
    const res = await api(other, "POST", `/habits/${id}/logs`, { date: "2026-01-15" });
    expect(res.status).toBe(404);
  });
});
