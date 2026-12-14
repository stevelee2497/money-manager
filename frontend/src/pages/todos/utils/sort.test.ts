import { describe, expect, it } from "vitest";
import type { Todo } from "../../../lib/types";
import { isOverdue, sortOpen } from "./sort";

const todo = (title: string, extra: Partial<Todo> = {}): Todo => ({ id: title, title, important: false, done: false, createdAt: "2026-01-01T00:00:00Z", ...extra });

describe("sortOpen", () => {
  it("puts important first, then earliest due date, then todos without a due date", () => {
    const sorted = sortOpen([todo("none"), todo("late", { dueDate: "2026-02-01" }), todo("soon", { dueDate: "2026-01-10" }), todo("star", { important: true, dueDate: "2026-03-01" })]);
    expect(sorted.map((t) => t.title)).toEqual(["star", "soon", "late", "none"]);
  });

  it("leaves out done todos", () => {
    expect(sortOpen([todo("a", { done: true }), todo("b")]).map((t) => t.title)).toEqual(["b"]);
  });
});

describe("isOverdue", () => {
  it("is true only for open todos due before today", () => {
    expect(isOverdue(todo("a", { dueDate: "2026-01-09" }), "2026-01-10")).toBe(true);
    expect(isOverdue(todo("a", { dueDate: "2026-01-10" }), "2026-01-10")).toBe(false);
    expect(isOverdue(todo("a", { dueDate: "2026-01-09", done: true }), "2026-01-10")).toBe(false);
    expect(isOverdue(todo("a"), "2026-01-10")).toBe(false);
  });
});
