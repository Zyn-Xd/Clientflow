/** Business dates are plain YYYY-MM-DD strings in the workspace timezone; timestamps are UTC. */

export const isDate = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

export const todayIn = (timezone: string, now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const formatDate = (date: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${date.slice(0, 10)}T00:00:00Z`));

export const formatDateTime = (timestamp: string, timezone: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: timezone }).format(new Date(timestamp));

export const RANGE_PRESETS = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "year", label: "This year" },
  { value: "custom", label: "Custom range" },
] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number]["value"];
export type DateRange = { preset: RangePreset; from: string; to: string };

export function resolveRange(params: { range?: string; from?: string; to?: string }, timezone: string, now = new Date()): DateRange {
  const today = todayIn(timezone, now);
  if (params.range === "custom" && isDate(params.from) && isDate(params.to) && params.from <= params.to && addDays(params.from, 3650) >= params.to) {
    return { preset: "custom", from: params.from, to: params.to };
  }
  switch (params.range) {
    case "7d": return { preset: "7d", from: addDays(today, -6), to: today };
    case "90d": return { preset: "90d", from: addDays(today, -89), to: today };
    case "year": return { preset: "year", from: `${today.slice(0, 4)}-01-01`, to: today };
    default: return { preset: "30d", from: addDays(today, -29), to: today };
  }
}
