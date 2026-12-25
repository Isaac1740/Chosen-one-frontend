import { describe, expect, it } from "vitest";
import { addMonths, currentMonth } from "@/lib/format";
import { amountError, formatINR } from "@/lib/money";

describe("money", () => {
  it("groups the Indian way without losing precision", () => {
    expect(formatINR("0.00")).toBe("₹0.00");
    // AC-042: the pending amounts of the four examples.
    expect(["1000.00", "600.00"].map(formatINR)).toEqual(["₹1,000.00", "₹600.00"]);
    expect(formatINR("1000.00")).toBe("₹1,000.00");
    expect(formatINR("123456.7")).toBe("₹1,23,456.70");
    expect(formatINR("9999999999.99")).toBe("₹9,99,99,99,999.99");
  });

  it("validates amounts as text", () => {
    expect(amountError("0", { positive: false })).toBeUndefined();
    expect(amountError("0.00", { positive: true })).toBeDefined();
    expect(amountError("10.005", { positive: true })).toBeDefined();
    expect(amountError("-1", { positive: false })).toBeDefined();
    expect(amountError("1,000", { positive: true })).toBeDefined();
    expect(amountError("12345678901", { positive: true })).toBeDefined();
  });
});

describe("months", () => {
  it("uses the business timezone and crosses years", () => {
    // 20:00 UTC on 31 December is already January in Asia/Kolkata.
    expect(currentMonth(new Date("2026-12-31T20:00:00Z"))).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
  });
});
