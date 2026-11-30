import { describe, expect, it } from "vitest";
import { parseSql } from "../../src/lib/db";

describe("parseSql", () => {
  it("replaces @name with ? in bind order, repeated names bind again", () => {
    const q = parseSql("SELECT 1 WHERE a = @a AND (@b IS NULL OR c = @b) AND d = @a", { a: 1, b: "x" });
    expect(q.sql).toBe("SELECT 1 WHERE a = ? AND (? IS NULL OR c = ?) AND d = ?");
    expect(q.values).toEqual([1, "x", "x", 1]);
  });

  it("expands arrays and turns an empty array into NULL", () => {
    expect(parseSql("x IN (@ids)", { ids: ["a", "b", "c"] })).toEqual({ sql: "x IN (?,?,?)", values: ["a", "b", "c"] });
    expect(parseSql("x IN (@ids)", { ids: [] })).toEqual({ sql: "x IN (NULL)", values: [] });
  });

  it("binds undefined as NULL", () => {
    expect(parseSql("x = @a", { a: undefined }).values).toEqual([null]);
  });

  it("throws when a param is missing", () => {
    expect(() => parseSql("x = @a", {})).toThrow("Missing SQL param @a");
  });

  it("ignores @ and colons inside string literals", () => {
    const q = parseSql("SELECT '12:30', 'it''s @x' WHERE a = @a", { a: 1 });
    expect(q.sql).toBe("SELECT '12:30', 'it''s @x' WHERE a = ?");
    expect(q.values).toEqual([1]);
  });

  it("no longer treats :name as a param", () => {
    expect(parseSql("x = :a", {})).toEqual({ sql: "x = :a", values: [] });
  });
});
