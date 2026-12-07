import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("CreateHabit", () => {
  it("HABITS-CREATE-001: missing token returns 401", async () => {
    const res = await api(null, "POST", "/habits", { name: "Water" });
    expect(res.status).toBe(401);
  });

  it("HABITS-CREATE-002: valid habit returns its id", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "POST", "/habits", { name: "Water", icon: "💧" });
    expect(res.status).toBe(200);
    expect(res.body.id).toBeTruthy();
  });

  it("HABITS-CREATE-003: missing name returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "POST", "/habits", { icon: "💧" });
    expect(res.status).toBe(400);
  });
});
