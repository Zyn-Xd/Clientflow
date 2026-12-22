import Image, { type StaticImageData } from "next/image";
import { cn } from "@/lib/utils";
import { Rise } from "./rise";

/** A real screenshot of the demo workspace, with a phone version so it stays readable on small screens. */
export function Preview({ wide, phone, alt, caption, priority, sizes = "(min-width: 1200px) 1120px, 100vw", className }: { wide: StaticImageData; phone: StaticImageData; alt: string; caption: string; priority?: boolean; sizes?: string; className?: string }) {
  const frame = "overflow-hidden rounded-xl border border-gray-300/70 bg-canvas shadow-[0_24px_60px_-24px_rgb(17_24_39/0.22)]";
  return (
    <figure className={className}>
      <Rise>
        <div className={cn(frame, "hidden sm:block")}><Image src={wide} alt={alt} sizes={sizes} priority={priority} className="h-auto w-full" /></div>
        <div className={cn(frame, "mx-auto max-w-80 sm:hidden")}><Image src={phone} alt={alt} sizes="320px" className="h-auto w-full" /></div>
      </Rise>
      <figcaption className="mt-3 text-center text-[13px] text-muted sm:text-left">{caption}</figcaption>
    </figure>
  );
}
