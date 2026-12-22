import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/** Only same-site paths may be used as redirect targets. */
export const safePath = (value: string | null | undefined, fallback = "/dashboard") =>
  value && /^\/(?![/\\])[^\\\s]*$/.test(value) ? value : fallback;

export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/** Strips characters that have meaning in PostgREST filter expressions or LIKE patterns. */
export const searchTerm = (value: string | undefined) => (value ?? "").replace(/[%*,()"\\:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "?";
