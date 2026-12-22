import Link from "next/link";
import { Logo } from "@/components/brand";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center px-6">
      <Link href="/" className="mb-10"><Logo /></Link>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 mb-6 text-muted">The link may be mistyped, or the page may have moved.</p>
      <ButtonLink href="/" variant="secondary">Go to the homepage</ButtonLink>
    </main>
  );
}
