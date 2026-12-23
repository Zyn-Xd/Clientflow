import "server-only";
import { createClient } from "@supabase/supabase-js";
import { serviceRoleKey, supabaseEnv } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Bypasses Row Level Security. Only for work with no signed-in user (verified provider payments, the scheduled
 * job, notification emails, rate limiting, the contact form) and for the site owner's page in site-admin.ts.
 */
export function createAdminClient() {
  const key = serviceRoleKey();
  if (!key) return null;
  return createClient<Database>(supabaseEnv().url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
