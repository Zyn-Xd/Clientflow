import { createHash, timingSafeEqual } from "node:crypto";
import { cronSecret } from "@/lib/env";
import { dispatchNotificationEmails } from "@/lib/email/notifications";
import { createAdminClient } from "@/lib/supabase/admin";

/** Called by Vercel Cron, which sends "Authorization: Bearer <CRON_SECRET>". */
export async function GET(request: Request) {
  const secret = cronSecret(), digest = (v: string) => createHash("sha256").update(v).digest();
  if (!secret || !timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) return new Response("Unauthorized", { status: 401 });
  const admin = createAdminClient();
  if (!admin) return new Response("Not configured", { status: 503 });
  const { error } = await admin.rpc("sweep_due_invoices");
  if (error) return Response.json({ ok: false }, { status: 500 });
  return Response.json({ ok: true, emailsSent: await dispatchNotificationEmails() });
}
