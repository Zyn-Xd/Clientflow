import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { UserError } from "@/lib/action";

const LIMITS = {
  "sign-in": [20, 300], "sign-up": [20, 3600], "password-reset": [10, 3600], contact: [5, 3600],
  checkout: [10, 600], "invoice-email": [40, 3600], invite: [40, 3600], password: [8, 900],
} as const satisfies Record<string, readonly [max: number, windowSeconds: number]>;

/**
 * Fixed-window limit shared across server instances. The subject is an IP address by default and is
 * stored hashed. Without a service-role key it is skipped; Supabase Auth still applies its own limits.
 */
export async function rateLimit(action: keyof typeof LIMITS, subject?: string) {
  const admin = createAdminClient();
  if (!admin) return;
  const who = subject ?? (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const [max, seconds] = LIMITS[action];
  const key = `${action}:${createHash("sha256").update(who.toLowerCase()).digest("hex").slice(0, 32)}`;
  const { data, error } = await admin.rpc("hit_rate_limit", { p_key: key, p_max: max, p_window_seconds: seconds });
  if (error) return console.error("[rate-limit]", error.code);
  if (data === false) throw new UserError("Too many attempts. Please wait a few minutes and try again.");
}
