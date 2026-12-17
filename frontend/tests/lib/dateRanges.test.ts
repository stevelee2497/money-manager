import { describe, expect, it } from "vitest";
import { DATE_RANGE, resolveDateRange } from "../../src/lib/dateRanges";

const TODAY = new Date(2026, 9, 10);
const NO_CUSTOM = { from: null, to: null };

describe("resolveDateRange", () => {
  it("resolves this month, last month and this year", () => {
    expect(resolveDateRange(DATE_RANGE.thisMonth, TODAY)).toEqual({ from: "2026-10-01", to: "2026-10-31" });
    expect(resolveDateRange(DATE_RANGE.lastMonth, TODAY)).toEqual({ from: "2026-09-01", to: "2026-09-30" });
    expect(resolveDateRange(DATE_RANGE.lastThreeMonths, TODAY)).toEqual({ from: "2026-08-01", to: "2026-10-31" });
    expect(resolveDateRange(DATE_RANGE.thisYear, TODAY)).toEqual({ from: "2026-01-01", to: "2026-12-31" });
  });

  it("is unbounded for All", () => {
    expect(resolveDateRange(DATE_RANGE.all, TODAY)).toEqual(NO_CUSTOM);
  });
});
