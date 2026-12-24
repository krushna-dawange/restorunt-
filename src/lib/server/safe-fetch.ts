import {
  getCurrentUser,
  getCurrentOrgContext,
  type CurrentUser,
  type OrgContext,
} from "@/lib/auth/context";
import { createPrivilegedServerSupabaseClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export type SafeFetchResult<T> = {
  data: T | null;
  error: string | null;
  user: CurrentUser | null;
  org: OrgContext["org"] | null;
};

/**
 * Load a page-level resource with honest failure modes.
 * `logic` runs with service-role context AFTER the caller has verified
 * identity and tenant membership; it must NEVER trust tenant ids from the
 * client. On any failure the caller renders the error state, not a crash.
 */
export async function safeFetch<T>(
  logic: (ctx: {
    user: CurrentUser;
    org: OrgContext["org"];
    service: SupabaseClient;
  }) => Promise<T>,
): Promise<SafeFetchResult<T>> {
  try {
    const user = await getCurrentUser();
    if (!user) return { data: null, error: "You must be signed in.", user: null, org: null };
    const context = await getCurrentOrgContext();
    if (!context) {
      return { data: null, error: "No organization selected yet.", user, org: null };
    }
    const service = await createPrivilegedServerSupabaseClient();
    const data = await logic({ user, org: context.org, service });
    return { data, error: null, user, org: context.org };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Could not load data.", user: null, org: null };
  }
}
