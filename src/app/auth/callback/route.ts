import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Auth callback — exchanges the code returned by Supabase for a session cookie.
 * Handles email verification, password reset, and invitation flows.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/app/dashboard";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/app/dashboard";

  if (code) {
    const response = NextResponse.redirect(new URL(safeNext, url.origin));
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return request.headers.get("cookie")?.split(";").map((c) => {
              const [name, ...rest] = c.trim().split("=");
              return { name: name, value: rest.join("=") };
            }) ?? [];
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options),
            );
          },
        },
      },
    );
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return response;
    }
    // Session exchange failed (expired/invalid link) — fall through to the error page.
  }

  const errorUrl = new URL("/login", url.origin);
  errorUrl.searchParams.set("error", "invalid_link");
  return NextResponse.redirect(errorUrl);
}
