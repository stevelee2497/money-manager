import { describe, expect, it } from "vitest";
import type { Resource } from "@angular/core";
import { valueOf } from "../../src/lib/resource";

const fake = (hasValue: boolean, value: unknown) =>
  ({
    hasValue: () => hasValue,
    value: () => {
      if (!hasValue) throw new Error("errored");
      return value;
    },
  }) as unknown as Resource<unknown>;

describe("valueOf", () => {
  it("returns the value when the resource has one", () => {
    expect(valueOf(fake(true, [1, 2]))).toEqual([1, 2]);
  });

  it("returns undefined instead of throwing in error state", () => {
    expect(valueOf(fake(false, undefined))).toBeUndefined();
  });
});
