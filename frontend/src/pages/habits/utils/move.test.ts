import { describe, expect, it } from "vitest";
import { move } from "./move";

describe("move", () => {
  it("moves an item forward", () => {
    expect(move(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
  });

  it("moves an item backward without mutating the input", () => {
    const list = ["a", "b", "c"];
    expect(move(list, 2, 0)).toEqual(["c", "a", "b"]);
    expect(list).toEqual(["a", "b", "c"]);
  });
});
