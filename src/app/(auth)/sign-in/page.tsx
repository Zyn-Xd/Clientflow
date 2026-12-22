import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthHeading } from "@/components/auth-heading";
import { SignInForm } from "@/components/auth-forms";
import { getUser } from "@/lib/auth";
import { safePath } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  if (await getUser()) redirect(safePath(next));
  return (
    <>
      <AuthHeading title="Sign in">New to ClientFlow? <Link href="/sign-up">Create an account</Link></AuthHeading>
      <SignInForm next={next ?? null} notice={error === "link" ? "That link has expired or was already used. Sign in, or request a new one." : undefined} />
    </>
  );
}
