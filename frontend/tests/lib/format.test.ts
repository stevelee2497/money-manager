import { describe, expect, it } from "vitest";
import { formatAmount, formatCompactAmount, formatDisplayDate, formatPercent, signedAmount } from "../../src/lib/format";

describe("formatCompactAmount", () => {
  it("shows millions as M and smaller amounts in full", () => {
    expect(formatCompactAmount(50_000_000)).toBe("50M");
    expect(formatCompactAmount(1_250_000)).toBe("1.3M");
    expect(formatCompactAmount(999_999)).toBe("999,999");
  });
});

describe("formatAmount", () => {
  it("formats amounts without decimals and with separators", () => {
    expect(formatAmount(1234567.8)).toBe("1,234,568");
  });
});

describe("signedAmount", () => {
  it("signs amounts by type", () => {
    expect(signedAmount(1500, "Income")).toBe("+1,500");
    expect(signedAmount(1500, "Expense")).toBe("-1,500");
  });
});

describe("formatDisplayDate", () => {
  it("formats dates as dd MMM", () => {
    expect(formatDisplayDate("2026-10-05")).toBe("05 Oct");
  });
});

describe("formatPercent", () => {
  it("formats percentages with one decimal", () => {
    expect(formatPercent(0.12345)).toBe("12.3%");
  });
});
