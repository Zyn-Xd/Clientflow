import Image from "next/image";
import { cn } from "@/lib/utils";

export const Logo = ({ className }: { className?: string }) => <Image src="/brand/logo.png" alt="ClientFlow" width={700} height={160} priority className={cn("h-8 w-auto", className)} />;
export const Mark = ({ className }: { className?: string }) => <Image src="/brand/mark.png" alt="ClientFlow" width={256} height={256} className={cn("size-8", className)} />;
