import Link from "next/link";
import { ArrowLeft } from "lucide-react";
export const BackLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="mb-2 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink print:hidden"><ArrowLeft className="size-3.5" aria-hidden />{children}</Link>
);
