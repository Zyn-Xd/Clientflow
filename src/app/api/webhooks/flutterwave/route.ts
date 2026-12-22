import { after } from "next/server";
import { z } from "zod";
import { dispatchNotificationEmails } from "@/lib/email/notifications";
import { isGenuineWebhook } from "@/lib/payments/flutterwave";
import { processTransaction } from "@/lib/payments/process";
import { createAdminClient } from "@/lib/supabase/admin";

const payload = z.object({ event: z.string().max(80), data: z.object({ id: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]), status: z.string().max(40).optional() }) });

export async function POST(request: Request) {
  if (!isGenuineWebhook(request.headers.get("verif-hash"))) return new Response("Invalid signature", { status: 401 });
  const parsed = payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response("Ignored", { status: 200 });
  const { event, data } = parsed.data;
  const admin = createAdminClient();
  if (!admin) return new Response("Not configured", { status: 503 });

  const key = `${event}:${data.id}:${data.status ?? ""}`;
  const { data: seen, error } = await admin.from("webhook_events").select("id, status, attempts").eq("provider", "flutterwave").eq("event_key", key).maybeSingle();
  if (error) return new Response("Try again", { status: 500 });
  if (seen && ["processed", "ignored"].includes(seen.status)) return new Response("Already handled", { status: 200 });
  // Only the ids are kept: the payload holds the payer's personal details, and we re-fetch the facts anyway.
  if (seen) await admin.from("webhook_events").update({ attempts: seen.attempts + 1 }).eq("id", seen.id);
  else await admin.from("webhook_events").upsert({ provider: "flutterwave", event_key: key, event_type: event }, { onConflict: "provider,event_key", ignoreDuplicates: true });
  const finish = (status: string, detail: string) => admin.from("webhook_events").update({ status, detail, processed_at: new Date().toISOString() }).eq("provider", "flutterwave").eq("event_key", key);

  if (event !== "charge.completed") {
    await finish("ignored", "Event type not used");
    return new Response("Ignored", { status: 200 });
  }
  try {
    const outcome = await processTransaction(String(data.id));
    // A pending charge is left open so that a later delivery is processed.
    await (outcome === "pending" ? finish("received", outcome) : finish("processed", outcome));
    if (outcome === "recorded") after(dispatchNotificationEmails);
    return new Response("OK", { status: 200 });
  } catch (cause) {
    console.error("[webhook]", cause instanceof Error ? cause.message : "failed");
    await finish("failed", "Verification or recording failed");
    return new Response("Try again", { status: 500 }); // Flutterwave retries
  }
}
