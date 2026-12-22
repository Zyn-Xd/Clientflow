import type { Metadata } from "next";
import { EmailForm, PasswordForm, ProfileForm } from "@/components/app/settings-forms";
import { requireContext } from "@/lib/auth";
import { publicUrl } from "@/lib/storage-url";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const { supabase, user } = await requireContext();
  const { data } = await supabase.from("profiles").select("full_name, avatar_path").eq("id", user.id).single();
  return <div className="space-y-4"><ProfileForm fullName={data?.full_name ?? ""} avatar={publicUrl("avatars", data?.avatar_path)} /><EmailForm email={user.email} /><PasswordForm /></div>;
}
