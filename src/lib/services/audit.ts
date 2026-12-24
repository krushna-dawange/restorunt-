import type { SupabaseClient } from "@supabase/supabase-js";

/** Append-only audit record. Best-effort: never blocks the underlying flow. */
export async function recordAudit(
  service: SupabaseClient,
  entry: {
    organizationId: string | null;
    actorUserId: string | null;
    action: string;
    resourceType: string;
    resourceId?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  try {
    await service.from("audit_logs").insert({
      organization_id: entry.organizationId,
      actor_user_id: entry.actorUserId,
      action: entry.action,
      resource_type: entry.resourceType,
      resource_id: entry.resourceId ?? null,
      metadata: entry.metadata ?? {},
    });
  } catch {
    // Audit is best-effort here; real-time alerting is a deployment concern.
  }
}
