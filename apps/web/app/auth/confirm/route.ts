import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeRedirectPath } from "@repo/shared";
import { createClient } from "@/lib/supabase/server";

// Links in Supabase auth emails point here (templates use {{ .SiteURL }}/auth/confirm?token_hash=…&type=…&next=…).
// Verifying the token hash works in any browser, unlike the default PKCE link, which only works in the
// browser that asked for it (a reset requested in the mobile app would fail on the web).
const ALLOWED_TYPES: EmailOtpType[] = ["recovery", "signup", "email", "email_change"];

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const fallback = type === "recovery" ? "/app/reset-password" : "/app";
  // Same-site paths only, so the link can't be turned into an open redirect (tested in packages/shared).
  const next = safeRedirectPath(searchParams.get("next"), request.url, fallback);

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }

  const failure = type === "recovery" ? "/app/forgot-password?error=link" : "/app/sign-in";
  return NextResponse.redirect(new URL(failure, request.url));
}
