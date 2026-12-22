import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthHeading } from "@/components/auth-heading";
import { SignUpForm } from "@/components/auth-forms";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create an account", description: "Create a free ClientFlow account and set up your business workspace." };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  if (await getUser()) redirect("/dashboard");
  return (
    <>
      <AuthHeading title="Create your account">Already have one? <Link href="/sign-in">Sign in</Link></AuthHeading>
      <SignUpForm email={email} />
    </>
  );
}
