import type { Metadata } from "next";
import { createHash } from "node:crypto";
import Link from "next/link";
import { Logo } from "@/components/brand";
import { AuthHeading } from "@/components/auth-heading";
import { AcceptButton } from "@/components/onboarding-form";
import { ButtonLink, Button } from "@/components/ui/button";
import { getUser } from "@/lib/auth";
import { signOut } from "@/lib/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { ROLE_INFO, type Role } from "@/lib/permissions";

export const metadata: Metadata = { title: "Join a workspace", robots: { index: false } };

type Invitation = { workspace: string; role: Role; email: string; state: "pending" | "accepted" | "revoked" | "expired" };

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const supabase = await createClient();
  const [{ data }, user] = await Promise.all([supabase.rpc("get_invitation", { p_token_hash: createHash("sha256").update(token).digest("hex") }), getUser()]);
  const invitation = data as Invitation | null;
  return (
    <main className="mx-auto min-h-dvh max-w-sm px-6 py-16">
      <Link href="/" className="mb-10 inline-block"><Logo /></Link>
      {!invitation || invitation.state !== "pending" ? (
        <>
          <AuthHeading title="This invitation is no longer valid">{invitation?.state === "accepted" ? "It has already been accepted." : "It may have expired or been withdrawn. Ask the person who invited you for a new link."}</AuthHeading>
          <ButtonLink href="/dashboard" variant="secondary">Go to ClientFlow</ButtonLink>
        </>
      ) : (
        <>
          <AuthHeading title={`Join ${invitation.workspace}`}>You have been invited as {ROLE_INFO[invitation.role].label.toLowerCase()}. {ROLE_INFO[invitation.role].description}</AuthHeading>
          {!user ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm">Continue with <strong className="font-medium">{invitation.email}</strong>.</p>
              <ButtonLink href={`/sign-up?email=${encodeURIComponent(invitation.email)}`}>Create an account</ButtonLink>
              <ButtonLink href={`/sign-in?next=/invite/${encodeURIComponent(token)}`} variant="secondary">I already have an account</ButtonLink>
            </div>
          ) : user.email.toLowerCase() === invitation.email ? <AcceptButton target={{ token }} /> : (
            <div className="space-y-4 text-sm">
              <p>This invitation is for <strong className="font-medium">{invitation.email}</strong>, but you are signed in as {user.email}.</p>
              <form action={signOut}><Button type="submit" variant="secondary">Sign out</Button></form>
            </div>
          )}
        </>
      )}
    </main>
  );
}
