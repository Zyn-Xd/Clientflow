"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { RANGE_PRESETS, type DateRange } from "@/lib/dates";
import { Button } from "./button";
import { Field, Input, Select } from "./form";

/** Filters live in the URL, so they survive refresh, can be shared, and apply to exports. */
function useUrlParams() {
  const router = useRouter(), pathname = usePathname(), current = useSearchParams();
  const [pending, start] = useTransition();
  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(current);
    for (const [key, value] of Object.entries({ page: "", ...changes })) if (value) next.set(key, value); else next.delete(key);
    start(() => router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false }));
  };
  return { current, set, pending };
}

export function SearchInput({ placeholder }: { placeholder: string }) {
  const { current, set, pending } = useUrlParams();
  const [value, setValue] = useState(current.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const change = (next: string, wait = 300) => {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => set({ q: next.trim() }), wait);
  };
  return (
    <div role="search" className="relative w-full sm:w-72" aria-busy={pending}>
      <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" aria-hidden />
      <Input type="text" inputMode="search" value={value} onChange={(e) => change(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="px-9" />
      {value && <button type="button" aria-label="Clear search" onClick={() => change("", 0)} className="absolute top-2 right-2 rounded p-1 text-muted hover:text-ink"><X className="size-4" /></button>}
    </div>
  );
}

export function FilterSelect({ name, label, options, all }: { name: string; label: string; all?: string; options: readonly { value: string; label: string }[] }) {
  const { current, set } = useUrlParams();
  return (
    <Select aria-label={label} className="flex-1 sm:w-44 sm:flex-none" value={current.get(name) ?? ""} onChange={(e) => set({ [name]: e.target.value })}>
      {all && <option value="">{all}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </Select>
  );
}

export function DateRangeFilter({ range, all }: { range: DateRange | null; all?: string }) {
  const { set } = useUrlParams();
  const [custom, setCustom] = useState(range?.preset === "custom");
  const [from, setFrom] = useState(range?.from ?? ""), [to, setTo] = useState(range?.to ?? "");
  const invalid = !from || !to || from > to;
  return (
    <div className="flex w-full flex-wrap items-end gap-2 sm:w-auto">
      <Select aria-label="Date range" className="w-full sm:w-40" value={custom ? "custom" : (range?.preset ?? "")}
        onChange={(e) => { const value = e.target.value; setCustom(value === "custom"); if (value !== "custom") set({ range: value, from: "", to: "" }); }}>
        {all && <option value="">{all}</option>}
        {RANGE_PRESETS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
      </Select>
      {custom && (
        <form className="flex w-full items-end gap-2 sm:w-auto" onSubmit={(e) => { e.preventDefault(); if (!invalid) set({ range: "custom", from, to }); }}>
          <Field label="From" hideLabel className="flex-1"><Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To" hideLabel className="flex-1"><Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></Field>
          <Button type="submit" variant="secondary" disabled={invalid}>Apply</Button>
        </form>
      )}
    </div>
  );
}
