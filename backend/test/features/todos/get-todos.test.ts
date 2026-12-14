import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("GetTodos", () => {
  it("TODOS-LIST-001: missing token returns 401", async () => {
    const res = await api(null, "GET", "/todos");
    expect(res.status).toBe(401);
  });

  it("TODOS-LIST-002: returns only the caller's todos", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    await api(owner, "POST", "/todos", { title: "Pay rent" });
    await api(other, "POST", "/todos", { title: "Buy milk" });
    const res = await api(owner, "GET", "/todos");
    expect(res.status).toBe(200);
    expect(res.body.map((t: { title: string }) => t.title)).toEqual(["Pay rent"]);
  });
});
