import { describe, expect, it } from "vitest";
import { formatMoney, parseMoney, toDecimalString } from "@/lib/money";
import { calculateTotals } from "@/lib/invoice-totals";

describe("money", () => {
  it("parses amounts exactly", () => {
    expect(parseMoney("1,250.50", "NGN")).toBe(125050);
    expect(parseMoney("0.1", "NGN")).toBe(10);
    expect(parseMoney("1.15", "USD")).toBe(115); // 1.15 * 100 is 114.99… in floating point
    expect(parseMoney("500", "XOF")).toBe(500);
  });
  it("rejects anything ambiguous", () => {
    for (const bad of ["", "abc", "-5", "1.234", "1e5", "1.2.3", "99999999999999"]) expect(parseMoney(bad, "NGN")).toBeNull();
    expect(parseMoney("5.5", "XOF")).toBeNull();
  });
  it("round-trips through decimal strings", () => {
    for (const n of [0, 1, 99, 100, 125050]) expect(parseMoney(toDecimalString(n, "NGN"), "NGN")).toBe(n);
    expect(toDecimalString(-5, "NGN")).toBe("-0.05");
  });
  it("formats with the workspace currency", () => {
    expect(formatMoney(125050, "NGN")).toBe("₦1,250.50");
    expect(formatMoney(500, "XOF")).not.toContain(".");
  });
});

describe("invoice totals", () => {
  it("applies discount before tax", () => {
    const t = calculateTotals({ items: [{ quantity: "2", unitPrice: 10000 }, { quantity: "1.5", unitPrice: 333 }], discountType: "percent", discountValue: "10", taxRate: "7.5" });
    expect(t).toMatchObject({ subtotal: 20500, discount: 2050, tax: 1384, total: 19834 });
  });
  it("handles fixed discounts and flags one that is too large", () => {
    expect(calculateTotals({ items: [{ quantity: "1", unitPrice: 1000 }], discountType: "fixed", discountValue: 400, taxRate: "0" }).total).toBe(600);
    expect(calculateTotals({ items: [{ quantity: "1", unitPrice: 1000 }], discountType: "fixed", discountValue: 1001, taxRate: "0" }).discountTooLarge).toBe(true);
  });
  it("treats half-typed input as zero", () => {
    expect(calculateTotals({ items: [{ quantity: "", unitPrice: 1000 }], discountType: "none", discountValue: "", taxRate: "x" }).total).toBe(0);
  });
});
