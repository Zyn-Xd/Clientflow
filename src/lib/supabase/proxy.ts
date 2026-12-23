import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const APP_PATHS = ["/dashboard", "/customers", "/invoices", "/payments", "/expenses", "/reports", "/team", "/notifications", "/settings", "/onboarding", "/admin"];

/** Refreshes the session cookie and turns signed-out visitors away early. Pages and actions check again themselves. */
export async function updateSession(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isAppPath = APP_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });
  // Validates the token and refreshes it when needed. Must run before the response is returned.
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims && isAppPath) {
    const target = request.nextUrl.clone();
    target.pathname = "/sign-in";
    target.search = "";
    target.searchParams.set("next", pathname + search);
    const redirect = NextResponse.redirect(target);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }
  return response;
}
