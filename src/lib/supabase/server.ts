import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getPublicEnv, requireServerEnv } from "@/lib/env";

/**
 * Cookie-aware Supabase client for Server Components and Server Actions.
 * Uses the caller's session (publishable key + user cookies). Read-only for
 * tenant-scoped data: every query must be filtered by tenant context and
 * re-verified on the server.
 */
export async function createServerSupabaseClient() {
  const pub = getPublicEnv();
  const cookieStore = await cookies();
  return createServerClient(pub.supabaseUrl, pub.supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server components cannot set cookies — that is expected and handled
          // by the middleware session-refresh pattern.
        }
      },
    },
  });
}

/**
 * Service-role client for server-only privileged operations
 * (organization creation, invitation acceptance, QR token generation).
 * Restricted to server-side code. NEVER import in client components.
 * Callers MUST verify tenant context explicitly — the service role bypasses RLS.
 */
export async function createPrivilegedServerSupabaseClient() {
  const pub = getPublicEnv();
  const server = requireServerEnv();
  return createServerClient(pub.supabaseUrl, server.supabaseServiceRoleKey, {
    cookies: {
      getAll() {
        return [];
      },
      setAll() {},
    },
  });
}
