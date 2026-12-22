import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { AuthHeading } from "@/components/auth-heading";
import { NewPasswordForm } from "@/components/auth-forms";
import { getUser } from "@/lib/auth";
import { RECOVERY_COOKIE } from "@/lib/constants";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  const user = await getUser();
  if (!user || !(await cookies()).has(RECOVERY_COOKIE)) {
    return <AuthHeading title="This link has expired">Reset links work once and for a short time. <Link href="/forgot-password">Request a new link</Link></AuthHeading>;
  }
  return (
    <>
      <AuthHeading title="Choose a new password">For {user.email}. You will be signed out on your other devices.</AuthHeading>
      <NewPasswordForm />
    </>
  );
}
