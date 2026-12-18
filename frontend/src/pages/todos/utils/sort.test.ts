import { describe, expect, it } from "vitest";
import type { Todo } from "../../../lib/types";
import { isOverdue, sortOpen } from "./sort";

const todo = (title: string, extra: Partial<Todo> = {}): Todo => ({ id: title, title, important: false, done: false, createdAt: "2026-01-01T00:00:00Z", ...extra });

describe("sortOpen", () => {
  it("puts important first, then most recently created", () => {
    const sorted = sortOpen([
      todo("old", { createdAt: "2026-01-01T00:00:00Z" }),
      todo("new", { createdAt: "2026-01-03T00:00:00Z" }),
      todo("star", { important: true, createdAt: "2025-12-01T00:00:00Z" }),
      todo("mid", { createdAt: "2026-01-02T00:00:00Z" }),
    ]);
    expect(sorted.map((t) => t.title)).toEqual(["star", "new", "mid", "old"]);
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
