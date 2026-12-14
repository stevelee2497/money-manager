import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("DeleteTodo", () => {
  it("TODOS-DELETE-001: missing token returns 401", async () => {
    const res = await api(null, "DELETE", `/todos/${crypto.randomUUID()}`);
    expect(res.status).toBe(401);
  });

  it("TODOS-DELETE-002: deletes the todo", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/todos", { title: "Pay rent" })).body.id;
    const res = await api(user, "DELETE", `/todos/${id}`);
    const list = await api(user, "GET", "/todos");
    expect(res.status).toBe(200);
    expect(list.body).toEqual([]);
  });

  it("TODOS-DELETE-003: other user's todo returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const id = (await api(owner, "POST", "/todos", { title: "Pay rent" })).body.id;
    const res = await api(other, "DELETE", `/todos/${id}`);
    expect(res.status).toBe(404);
  });
});
