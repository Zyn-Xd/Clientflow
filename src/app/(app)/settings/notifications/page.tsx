import type { Metadata } from "next";
import { NotificationPreferences } from "@/components/app/notifications";
import { requireContext } from "@/lib/auth";
import { emailConfig } from "@/lib/env";

export const metadata: Metadata = { title: "Notification preferences" };

export default async function NotificationSettingsPage() {
  const { supabase, workspace, user } = await requireContext();
  const { data } = await supabase.from("workspace_members").select("muted_types, email_notifications").eq("workspace_id", workspace.id).eq("user_id", user.id).single();
  return <NotificationPreferences muted={data?.muted_types ?? []} email={data?.email_notifications ?? false} emailReady={!!emailConfig()} />;
}
