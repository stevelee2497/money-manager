import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("GetHabits", () => {
  it("HABITS-LIST-001: missing token returns 401", async () => {
    const res = await api(null, "GET", "/habits?date=2026-01-15");
    expect(res.status).toBe(401);
  });

  it("HABITS-LIST-002: counts only logs of the requested date", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/habits", { name: "Water", icon: "💧" })).body.id;
    await api(user, "POST", `/habits/${id}/logs`, { date: "2026-01-15" });
    await api(user, "POST", `/habits/${id}/logs`, { date: "2026-01-15" });
    await api(user, "POST", `/habits/${id}/logs`, { date: "2026-01-14" });
    const today = await api(user, "GET", "/habits?date=2026-01-15");
    const other = await api(user, "GET", "/habits?date=2026-01-16");
    expect(today.status).toBe(200);
    expect(today.body).toEqual([{ id, name: "Water", icon: "💧",     todayCount: 2, missedDays: 0 }]);
    expect(other.body[0].todayCount).toBe(0);
  });

      it("HABITS-LIST-005: missedDays counts days since the last log", async () => {
        const user = `auth0|${crypto.randomUUID()}`;
        await api(user, "POST", "/habits", { name: "Water" });
        const id = (await api(user, "POST", "/habits", { name: "Read" })).body.id;
        await api(user, "POST", `/habits/${id}/logs`, { date: "2026-01-12" });
        const res = await api(user, "GET", "/habits?date=2026-01-15");
        expect(res.body.find((h: { id: string }) => h.id === id).missedDays).        toBe(2);
                await api(user, "POST", `/habits/${id}/logs`, { date: "2026-01-14" });
                const yesterday = await api(user, "GET", "/habits?date=2026-01-15");
                expect(yesterday.body.find((h: { id: string }) => h.id === id).missedDays).toBe(0);
        expect(res.body.map((h: { missedDays: number }) => h.missedDays)).toContain(0);
      });

  it("HABITS-LIST-003: missing or invalid date returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    expect((await api(user, "GET", "/habits")).status).toBe(400);
    expect((await api(user, "GET", "/habits?date=15-01-2026")).status).toBe(400);
  });

  it("HABITS-LIST-004: only returns the user's own habits", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    await api(owner, "POST", "/habits", { name: "Water" });
    const res = await api(other, "GET", "/habits?date=2026-01-15");
    expect(res.body).toEqual([]);
  });
});
