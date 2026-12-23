import "server-only";

/** Server-side configuration. Values are read lazily so a missing integration never breaks the build. */
const read = (name: string) => process.env[name]?.trim() || undefined;

export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase is not configured. Copy .env.example to .env.local and set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  }
  return { url, key };
}

export const serviceRoleKey = () => read("SUPABASE_SERVICE_ROLE_KEY");
/** On Vercel, a forgotten NEXT_PUBLIC_APP_URL falls back to the project's own address, so email links never point at localhost. */
export function appUrl() {
  const vercel = read("VERCEL_PROJECT_PRODUCTION_URL");
  return (read("NEXT_PUBLIC_APP_URL") ?? (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
}
/** Supabase user ids that may open /admin. Ids, not emails: an id can never pass to someone else. */
export const siteAdminIds = () => (read("ADMIN_USER_IDS") ?? "").toLowerCase().split(",").map((id) => id.trim()).filter(Boolean);
export const cronSecret = () => read("CRON_SECRET");
export const contactInbox = () => read("CONTACT_EMAIL");

export function emailConfig() {
  const apiKey = read("RESEND_API_KEY");
  const from = read("EMAIL_FROM");
  return apiKey && from ? { apiKey, from } : null;
}

export type FlutterwaveConfig = { secretKey: string; webhookHash: string; mode: "test" | "live" };

/**
 * Online payments need the secret key, the webhook hash and the service-role key.
 * Live keys are refused unless FLUTTERWAVE_LIVE_ENABLED is explicitly "true".
 */
export function flutterwaveConfig(): FlutterwaveConfig | null {
  const secretKey = read("FLUTTERWAVE_SECRET_KEY");
  const webhookHash = read("FLUTTERWAVE_WEBHOOK_SECRET_HASH");
  if (!secretKey || !webhookHash || !serviceRoleKey()) return null;
  const mode = secretKey.startsWith("FLWSECK_TEST") ? "test" : "live";
  if (mode === "live" && read("FLUTTERWAVE_LIVE_ENABLED") !== "true") return null;
  return { secretKey, webhookHash, mode };
}
