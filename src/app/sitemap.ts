import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/features", "/pricing", "/about", "/contact", "/faq"].map((path) => ({ url: `${appUrl()}${path || "/"}` }));
}
