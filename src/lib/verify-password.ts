import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";

/** Confirms it is really the account holder, using a throwaway client so the current session is untouched. */
export async function verifyPassword(user: { id: string; email: string }, password: string) {
  await rateLimit("password", user.id);
  const { url, key } = supabaseEnv();
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await client.auth.signInWithPassword({ email: user.email, password });
  if (error) return false;
  await client.auth.signOut({ scope: "local" });
  return true;
}
