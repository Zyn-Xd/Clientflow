import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "@/components/auth-heading";
import { ResendButton } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Check your email" };

export default async function CheckEmailPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <>
      <AuthHeading title="Check your email">
        We sent a confirmation link{email ? <> to <strong className="font-medium text-ink">{email}</strong></> : null}. Open it to finish creating your account. If you already have an account, <Link href="/sign-in">sign in</Link> instead.
      </AuthHeading>
      {email && <ResendButton email={email} />}
    </>
  );
}
