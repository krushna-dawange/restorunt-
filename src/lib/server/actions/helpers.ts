"use server";

import { redirect } from "next/navigation";
import {
  getCurrentUser,
  getCurrentOrgContext,
  hasPermission,
  UnauthorizedError,
  type CurrentUser,
  type OrgContext,
} from "@/lib/auth/context";
import { createPrivilegedServerSupabaseClient } from "@/lib/supabase/server";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/** Standard action guard: auth → org context → permission → service. */
export async function guardedAction<T>(
  options: {
    permission?: string;
    allowNoOrg?: boolean;
  },
  fn: (ctx: { user: CurrentUser; org: OrgContext["org"]; service: Awaited<ReturnType<typeof createPrivilegedServerSupabaseClient>> }) => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "You must be signed in." };

    if (options.allowNoOrg) {
      const service = await createPrivilegedServerSupabaseClient();
      return { ok: true, data: await fn({ user, org: null as never, service }) };
    }

    const context = await getCurrentOrgContext();
    if (!context) {
      return { ok: false, error: "No organization found. Create or join an organization first." };
    }
    if (options.permission && !hasPermission(context, options.permission)) {
      return { ok: false, error: "You don't have permission to do this." };
    }

    const service = await createPrivilegedServerSupabaseClient();
    return { ok: true, data: await fn({ user, org: context.org, service }) };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong";
    return { ok: false, error: message };
  }
}
