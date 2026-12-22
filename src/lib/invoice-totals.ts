/**
 * Preview of invoice totals in the browser. public.save_invoice() is the authority;
 * both round half away from zero, and an integration test checks that they agree.
 */
export type TotalsInput = {
  items: { quantity: string; unitPrice: number }[];
  discountType: "none" | "percent" | "fixed";
  /** a percentage such as "7.5", or minor units for a fixed discount */
  discountValue: string | number;
  taxRate: string;
};

/** Decimal string to an integer scaled by 10^places. Invalid input counts as zero in the preview. */
function scaled(value: string | number, places: number): bigint {
  const match = /^(\d*)(?:\.(\d*))?$/.exec(String(value).trim());
  if (!match) return 0n;
  return BigInt((match[1] || "0") + (match[2] ?? "").slice(0, places).padEnd(places, "0"));
}

const divideRounded = (n: bigint, d: bigint) => (n * 2n + d) / (d * 2n);

export const lineAmount = (quantity: string, unitPrice: number) => Number(divideRounded(scaled(quantity, 3) * BigInt(unitPrice), 1000n));

export function calculateTotals(input: TotalsInput) {
  const subtotal = input.items.reduce((sum, item) => sum + BigInt(lineAmount(item.quantity, item.unitPrice)), 0n);
  const discount =
    input.discountType === "percent" ? divideRounded(subtotal * scaled(input.discountValue, 2), 10_000n)
    : input.discountType === "fixed" ? scaled(input.discountValue, 0)
    : 0n;
  const taxable = subtotal > discount ? subtotal - discount : 0n;
  const tax = divideRounded(taxable * scaled(input.taxRate, 2), 10_000n);
  return { subtotal: Number(subtotal), discount: Number(discount), tax: Number(tax), total: Number(taxable + tax), discountTooLarge: discount > subtotal };
}
