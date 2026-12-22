import { describe, expect, it } from "vitest";
import { addDays, isDate, resolveRange, todayIn } from "@/lib/dates";
import { toCsv } from "@/lib/csv";
import { safePath, searchTerm } from "@/lib/utils";

describe("dates", () => {
  const now = new Date("2026-03-01T23:30:00Z");
  it("uses the workspace timezone for today", () => {
    expect(todayIn("Africa/Lagos", now)).toBe("2026-03-02");
    expect(todayIn("America/New_York", now)).toBe("2026-03-01");
  });
  it("resolves presets inclusively", () => {
    expect(resolveRange({ range: "7d" }, "UTC", now)).toEqual({ preset: "7d", from: "2026-02-23", to: "2026-03-01" });
    expect(resolveRange({ range: "year" }, "UTC", now).from).toBe("2026-01-01");
  });
  it("falls back when a custom range is invalid", () => {
    expect(resolveRange({ range: "custom", from: "2026-03-05", to: "2026-03-01" }, "UTC", now).preset).toBe("30d");
    expect(resolveRange({ range: "custom", from: "x", to: "y" }, "UTC", now).preset).toBe("30d");
  });
  it("validates real calendar dates", () => {
    expect(isDate("2026-02-28")).toBe(true);
    expect(isDate("2026-02-30")).toBe(false);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("csv", () => {
  it("quotes and neutralises formulas", () => {
    const csv = toCsv(["a", "b"], [["=HYPERLINK(1)", 'say "hi", ok'], ["-5.00", -5], [null, "+234 800"]]);
    expect(csv).toBe("\uFEFFa,b\r\n'=HYPERLINK(1),\"say \"\"hi\"\", ok\"\r\n-5.00,-5\r\n,'+234 800\r\n");
  });
});

describe("input guards", () => {
  it("only allows same-site redirects", () => {
    expect(safePath("/invoices?x=1")).toBe("/invoices?x=1");
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "", null]) expect(safePath(bad)).toBe("/dashboard");
  });
  it("removes filter syntax from search", () => {
    expect(searchTerm("a%,b.eq.(x)")).toBe("a b.eq. x");
  });
});
