import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { appUrl, emailConfig } from "@/lib/env";
import { sendEmail } from "./send";
import { renderEmail } from "./templates";

/** Emails members who opted in. In-app notifications are already stored, so this is best effort. */
export async function dispatchNotificationEmails() {
  const admin = createAdminClient();
  if (!admin || !emailConfig()) return 0;
  const { data, error } = await admin.rpc("claim_notification_emails", { p_limit: 50 });
  if (error) {
    console.error("[notifications]", error.code);
    return 0;
  }
  const results = await Promise.all(data.map((n) => sendEmail({
    to: n.email, subject: `${n.title} (${n.workspace_name})`,
    ...renderEmail({ heading: n.title, paragraphs: n.body ? [n.body] : [], button: { label: "Open in ClientFlow", url: `${appUrl()}${n.link ?? "/notifications"}` }, footer: `You receive this because email notifications are on for ${n.workspace_name}. Turn them off in Settings, Notifications.` }),
  })));
  return results.filter((r) => r === "sent").length;
}
