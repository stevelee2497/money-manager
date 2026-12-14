import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("UpdateTodo", () => {
  it("TODOS-UPDATE-001: missing token returns 401", async () => {
    const res = await api(null, "PATCH", `/todos/${crypto.randomUUID()}`, { done: true });
    expect(res.status).toBe(401);
  });

  it("TODOS-UPDATE-002: toggling done keeps the other fields", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/todos", { title: "Pay rent", notes: "Before the 5th", dueDate: "2026-01-05", important: true })).body.id;
    const res = await api(user, "PATCH", `/todos/${id}`, { done: true });
    const list = await api(user, "GET", "/todos");
    expect(res.status).toBe(200);
    expect(list.body[0]).toMatchObject({ title: "Pay rent", notes: "Before the 5th", dueDate: "2026-01-05", important: true, done: true });
  });

  it("TODOS-UPDATE-003: null clears the due date and notes", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/todos", { title: "Pay rent", notes: "Before the 5th", dueDate: "2026-01-05" })).body.id;
    await api(user, "PATCH", `/todos/${id}`, { notes: null, dueDate: null });
    const list = await api(user, "GET", "/todos");
    expect(list.body[0].notes).toBeUndefined();
    expect(list.body[0].dueDate).toBeUndefined();
  });

  it("TODOS-UPDATE-004: empty title returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const id = (await api(user, "POST", "/todos", { title: "Pay rent" })).body.id;
    const res = await api(user, "PATCH", `/todos/${id}`, { title: "  " });
    expect(res.status).toBe(400);
  });

  it("TODOS-UPDATE-005: other user's todo returns 404", async () => {
    const owner = `auth0|${crypto.randomUUID()}`;
    const other = `auth0|${crypto.randomUUID()}`;
    const id = (await api(owner, "POST", "/todos", { title: "Pay rent" })).body.id;
    const res = await api(other, "PATCH", `/todos/${id}`, { done: true });
    expect(res.status).toBe(404);
  });
});
