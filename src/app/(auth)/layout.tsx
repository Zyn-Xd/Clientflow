import Link from "next/link";
import { Logo } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <header className="px-6 py-5"><Link href="/" aria-label="ClientFlow home" className="inline-block"><Logo /></Link></header>
      <main className="mx-auto w-full max-w-sm flex-1 px-6 py-10 sm:py-16">{children}</main>
    </div>
  );
}
