import { describe, expect, it } from "vitest";
import { addTax, calculateTax, splitEvenly } from "@/lib/billing/tax";

describe("calculateTax", () => {
  it("calculates GST-style 18% tax on integer minor units", () => {
    // ₹100.00 (10000 minor units) at 18% = ₹18.00 (1800 minor units)
    expect(calculateTax(10_000, 18)).toBe(1_800);
  });

  it("rounds half-up instead of floating error", () => {
    // ₹0.05 at 10% = ₹0.005 → half-up → 1 minor unit
    expect(calculateTax(5, 10)).toBe(1);
  });

  it("does not accumulate float drift", () => {
    // ₹19.99 (1999 minor units) at 3.5% = 69.965 → rounds to 70 minor units
    expect(calculateTax(1999, 3.5)).toBe(70);
  });

  it("rejects non-integer amounts", () => {
    expect(() => calculateTax(12.5, 18)).toThrow();
  });

  it("handles fractional rates", () => {
    // 1000 * 2.5% = 25
    expect(calculateTax(1000, 2.5)).toBe(25);
  });
});

describe("addTax", () => {
  it("sums subtotal and tax", () => {
    expect(addTax(10_000, 1_800)).toBe(11_800);
  });

  it("rejects non-integer inputs", () => {
    expect(() => addTax(10.5, 1)).toThrow();
  });
});

describe("splitEvenly", () => {
  it("splits exactly when divisible", () => {
    expect(splitEvenly(1000, 4)).toEqual([250, 250, 250, 250]);
  });

  it("distributes the remainder deterministically", () => {
    const parts = splitEvenly(1001, 3);
    // base = 333, remainder = 2 → first two parts get +1
    expect(parts).toEqual([334, 334, 333]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(1001);
  });

  it("rejects zero or negative part counts", () => {
    expect(() => splitEvenly(100, 0)).toThrow();
  });
});
