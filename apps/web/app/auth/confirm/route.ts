import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Links in Supabase auth emails point here (templates use {{ .SiteURL }}/auth/confirm?token_hash=…&type=…&next=…).
// Verifying the token hash works in any browser, unlike the default PKCE link, which only works in the
// browser that asked for it (a reset requested in the mobile app would fail on the web).
const ALLOWED_TYPES: EmailOtpType[] = ["recovery", "signup", "email", "email_change"];

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(request, searchParams.get("next"), type);

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }

  const failure = type === "recovery" ? "/app/forgot-password?error=link" : "/app/sign-in";
  return NextResponse.redirect(new URL(failure, request.url));
}

/**
 * Only same-site paths, so the link can't be turned into an open redirect. Parse first, then compare origins:
 * prefix checks alone miss tricks like "/%09/evil.com" (the URL parser drops the tab and makes it //evil.com).
 */
function safeNext(request: NextRequest, next: string | null, type: EmailOtpType | null): string {
  const fallback = type === "recovery" ? "/app/reset-password" : "/app";
  if (!next) return fallback;
  try {
    const url = new URL(next, request.url);
    if (url.origin !== request.nextUrl.origin) return fallback;
    return url.pathname + url.search;
  } catch {
    return fallback;
  }
}
