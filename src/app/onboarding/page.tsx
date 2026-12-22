import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand";
import { AcceptButton, DemoButton, OnboardingForm } from "@/components/onboarding-form";
import { getMemberships, requireUser } from "@/lib/auth";
import { signOut } from "@/lib/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { ROLE_INFO } from "@/lib/permissions";

export const metadata: Metadata = { title: "Set up your workspace" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const user = await requireUser();
  const memberships = await getMemberships();
  const adding = (await searchParams).new === "1";
  const supabase = await createClient();
  const [{ data: invitations }, { data: profile }] = await Promise.all([supabase.rpc("my_invitations"), supabase.from("profiles").select("full_name").eq("id", user.id).single()]);
  if (memberships.length > 0 && !adding && !invitations?.length) redirect("/dashboard");
  const hasDemo = memberships.some((m) => m.workspace.is_demo);

  return (
    <div className="min-h-dvh bg-white">
      <header className="flex items-center justify-between px-6 py-5">
        <Logo />
        {memberships.length > 0
          ? <Link href="/dashboard" className="text-sm font-medium text-gray-600 hover:text-ink">Back to dashboard</Link>
          : <form action={signOut}><button className="text-sm font-medium text-gray-600 hover:text-ink">Sign out</button></form>}
      </header>
      <main className="mx-auto max-w-2xl px-6 pt-6 pb-20 sm:pt-12">
        {!!invitations?.length && (
          <section className="mb-10 space-y-3" aria-label="Invitations">
            <h2 className="text-lg font-semibold">You have been invited</h2>
            {invitations.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line p-4">
                <p><strong className="font-medium">{i.workspace_name}</strong><br /><span className="text-muted">Join as {ROLE_INFO[i.role].label.toLowerCase()}</span></p>
                <AcceptButton target={{ id: i.id }} />
              </div>
            ))}
          </section>
        )}
        <h1 className="text-2xl font-semibold">{adding ? "Add another workspace" : "Set up your workspace"}</h1>
        <p className="mt-1.5 mb-8 text-muted">A workspace keeps one business’s customers, invoices and money together. Everything here can be changed later in settings, apart from the currency.</p>
        <OnboardingForm fullName={profile?.full_name ?? ""} email={user.email} />
        {!hasDemo && (
          <section className="mt-12 border-t border-line pt-8">
            <h2 className="text-sm font-semibold">Just looking around?</h2>
            <p className="mt-1 mb-4 text-muted">Open a separate demo workspace filled with invented customers and invoices. It is clearly labelled and never mixes with your own data.</p>
            <DemoButton />
          </section>
        )}
      </main>
    </div>
  );
}
