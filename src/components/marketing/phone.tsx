import Image, { type StaticImageData } from "next/image";
import { BatteryFull, Signal, Wifi } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A phone that runs off the bottom of whatever contains it. Sizes are relative to its own width (cqw),
 * so it keeps its proportions at any size. The image is cropped above the app's tab bar for the same reason.
 */
export function Phone({ src, alt, eager, className }: { src: StaticImageData; alt: string; eager?: boolean; className?: string }) {
  const button = "absolute w-[1.2cqw] bg-gray-600";
  return (
    <div className={cn("@container w-full", className)}>
      <div className="relative">
        <span aria-hidden className={cn(button, "top-[27cqw] -left-[0.9cqw] h-[8cqw] rounded-l-[0.8cqw]")} />
        <span aria-hidden className={cn(button, "top-[41cqw] -left-[0.9cqw] h-[14cqw] rounded-l-[0.8cqw]")} />
        <span aria-hidden className={cn(button, "top-[58cqw] -left-[0.9cqw] h-[14cqw] rounded-l-[0.8cqw]")} />
        <span aria-hidden className={cn(button, "top-[46cqw] -right-[0.9cqw] h-[21cqw] rounded-r-[0.8cqw]")} />
        <div className="relative rounded-t-[16cqw] bg-linear-to-b from-gray-400 via-gray-600 to-gray-700 px-[1.1cqw] pt-[1.1cqw] shadow-[0_24px_60px_-16px_rgb(0_0_0/0.5)]">
          <div className="rounded-t-[15cqw] bg-black px-[2.6cqw] pt-[2.6cqw]">
            <div className="overflow-hidden rounded-t-[12.4cqw] bg-white">
              <div aria-hidden className="relative flex h-[13cqw] items-center justify-between px-[8cqw] text-ink">
                <span className="tabular text-[4.3cqw] leading-none font-semibold">9:41</span>
                <span className="absolute top-[2.4cqw] left-1/2 h-[8cqw] w-[27cqw] -translate-x-1/2 rounded-full bg-black" />
                <span className="flex items-center gap-[1cqw] [&_svg]:size-[4.6cqw]"><Signal strokeWidth={3} /><Wifi strokeWidth={2.75} /><BatteryFull strokeWidth={2.25} className="size-[6cqw]!" /></span>
              </div>
              <Image src={src} alt={alt} sizes="320px" loading={eager ? "eager" : "lazy"} className="aspect-[1170/1640] w-full object-cover object-top" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A phone standing in its own colored panel, for product shots on small screens. */
export const PhonePanel = ({ src, alt, className }: { src: StaticImageData; alt: string; className?: string }) => (
  <div className={cn("overflow-hidden rounded-2xl bg-brand-800 px-6 pt-10", className)}><Phone src={src} alt={alt} className="mx-auto max-w-68" /></div>
);
