import { describe, expect, it } from "vitest";
import { api } from "../../helpers";

describe("CreateTodo", () => {
  it("TODOS-CREATE-001: missing token returns 401", async () => {
    const res = await api(null, "POST", "/todos", { title: "Pay rent" });
    expect(res.status).toBe(401);
  });

  it("TODOS-CREATE-002: valid todo is listed with defaults", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "POST", "/todos", { title: "Pay rent", notes: "Before the 5th", dueDate: "2026-01-05", important: true });
    const list = await api(user, "GET", "/todos");
    expect(res.status).toBe(200);
    expect(list.body).toEqual([expect.objectContaining({ id: res.body.id, title: "Pay rent", notes: "Before the 5th", dueDate: "2026-01-05", important: true, done: false })]);
  });

  it("TODOS-CREATE-003: missing title returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "POST", "/todos", { notes: "No title" });
    expect(res.status).toBe(400);
  });

  it("TODOS-CREATE-004: invalid due date returns 400", async () => {
    const user = `auth0|${crypto.randomUUID()}`;
    const res = await api(user, "POST", "/todos", { title: "Pay rent", dueDate: "05/01/2026" });
    expect(res.status).toBe(400);
  });
});
