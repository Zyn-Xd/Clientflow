import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/customers", "/invoices", "/payments", "/expenses", "/reports", "/team", "/notifications", "/settings", "/onboarding", "/admin", "/i/", "/invite/", "/auth/", "/api/"] },
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
