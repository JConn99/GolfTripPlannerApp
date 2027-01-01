import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@repo/shared";

/** Pages a signed-out visitor may see. Signed-in users are sent home from these. */
const AUTH_PAGES = ["/welcome", "/sign-in", "/sign-up", "/join", "/forgot-password"];
/** Open to everyone: email links land here signed out and leave signed in. */
const OPEN_PAGES = ["/auth/confirm"];

/**
 * Refresh the Supabase session on every request and redirect based on it.
 * Based on Supabase's Next.js SSR guide: always return (or copy cookies from)
 * the response `setAll` last built, or refreshed tokens are lost.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
        },
      },
    },
  );

  // Don't run code between createServerClient and getClaims(): it refreshes the
  // session. getClaims() verifies the token; never trust getSession() on the server.
  const { data } = await supabase.auth.getClaims();
  const signedIn = !!data?.claims;

  const { pathname } = request.nextUrl;
  const matches = (pages: string[]) => pages.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (matches(OPEN_PAGES)) return response;
  const onAuthPage = matches(AUTH_PAGES);

  if (!signedIn && !onAuthPage) return redirectKeepingCookies(request, response, "/welcome");
  if (signedIn && onAuthPage) return redirectKeepingCookies(request, response, "/");

  return response;
}

function redirectKeepingCookies(request: NextRequest, from: NextResponse, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) redirect.headers.set(header, value);
  }
  return redirect;
}
