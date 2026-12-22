import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { appUrl } from "@/lib/env";
import { RECOVERY_COOKIE } from "@/lib/constants";
import { safePath } from "@/lib/utils";

const OTP_TYPES: readonly string[] = ["email", "signup", "recovery", "email_change", "invite", "magiclink"];

/** Landing point for every email link: token_hash links (recommended templates) and PKCE codes (Supabase defaults). */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash"), type = params.get("type"), code = params.get("code");
  const next = safePath(params.get("next"), type === "recovery" ? "/reset-password" : "/onboarding");
  const supabase = await createClient();
  let verified = false;
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    verified = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType })).error;
  } else if (code) {
    verified = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }
  if (!verified) return NextResponse.redirect(`${appUrl()}/sign-in?error=link`);
  if (next === "/reset-password") {
    (await cookies()).set(RECOVERY_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: appUrl().startsWith("https"), maxAge: 900, path: "/" });
  }
  return NextResponse.redirect(`${appUrl()}${next}`);
}
