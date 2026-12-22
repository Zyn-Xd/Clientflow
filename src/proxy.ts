import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export const proxy = (request: NextRequest) => updateSession(request);

export const config = {
  // Static assets, the provider webhook and the scheduled job carry no user session.
  matcher: ["/((?!_next/static|_next/image|brand/|api/webhooks|api/cron|icon|apple-icon|opengraph-image|robots.txt|sitemap.xml).*)"],
};
