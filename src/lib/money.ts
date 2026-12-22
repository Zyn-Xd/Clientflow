/** Money is an integer number of minor units (kobo, cents) everywhere outside of input boxes. */

export const CURRENCIES = [
  { code: "NGN", name: "Nigerian naira" },
  { code: "USD", name: "US dollar" },
  { code: "GBP", name: "British pound" },
  { code: "EUR", name: "Euro" },
  { code: "GHS", name: "Ghanaian cedi" },
  { code: "KES", name: "Kenyan shilling" },
  { code: "ZAR", name: "South African rand" },
  { code: "RWF", name: "Rwandan franc" },
  { code: "UGX", name: "Ugandan shilling" },
  { code: "XOF", name: "West African CFA franc" },
  { code: "XAF", name: "Central African CFA franc" },
] as const;

// Keep in step with private.money() in the database.
const ZERO_DECIMAL = new Set(["XOF", "XAF", "RWF", "UGX"]);
export const currencyDecimals = (currency: string) => (ZERO_DECIMAL.has(currency) ? 0 : 2);

/** Largest amount accepted for a single record, in minor units. Mirrors the database check. */
export const MAX_AMOUNT = 10_000_000_000_000;

export function formatMoney(minor: number, currency: string, options: { compact?: boolean } = {}) {
  const decimals = currencyDecimals(currency);
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    ...(options.compact
      ? { notation: "compact", maximumFractionDigits: 1, minimumFractionDigits: 0 }
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals }),
  }).format(minor / 10 ** decimals);
}

/** Parses "1,250.50" into minor units without floating point. Returns null when it is not a valid amount. */
export function parseMoney(input: string, currency: string): number | null {
  const decimals = currencyDecimals(currency);
  const match = /^(\d{1,15})(?:\.(\d+))?$/.exec(input.replace(/[,\s]/g, ""));
  if (!match) return null;
  const fraction = match[2] ?? "";
  if (fraction.length > decimals) return null;
  const minor = Number(BigInt(match[1] + fraction.padEnd(decimals, "0")));
  return minor <= MAX_AMOUNT ? minor : null;
}

/** Minor units to a plain decimal string, for form inputs, CSV and provider requests. */
export function toDecimalString(minor: number, currency: string) {
  const decimals = currencyDecimals(currency);
  if (decimals === 0) return String(minor);
  const sign = minor < 0 ? "-" : "";
  const digits = String(Math.abs(minor)).padStart(decimals + 1, "0");
  return `${sign}${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`;
}
