import type { SupabaseClient } from "@supabase/supabase-js";
import { recordAudit } from "./audit";
import { generateToken, buildQrUrl } from "@/lib/qr/token";
import type { CurrentUser } from "@/lib/auth/context";

export type QrTokenRow = {
  id: string;
  organization_id: string;
  outlet_id: string;
  table_id: string;
  token: string;
  status: "active" | "revoked";
  activated_at: string;
  revoked_at: string | null;
  regenerated_at: string | null;
  created_at: string;
};

export async function getActiveQrForTable(
  service: SupabaseClient,
  tableId: string,
): Promise<QrTokenRow | null> {
  const { data, error } = await service
    .from("qr_tokens")
    .select("*")
    .eq("table_id", tableId)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as QrTokenRow) ?? null;
}

export async function getQrForTable(
  service: SupabaseClient,
  orgId: string,
  tableId: string,
): Promise<QrTokenRow | null> {
  const { data, error } = await service
    .from("qr_tokens")
    .select("*")
    .eq("table_id", tableId)
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as QrTokenRow) ?? null;
}

export async function generateQrToken(
  service: SupabaseClient,
  orgId: string,
  outletId: string,
  tableId: string,
  user: CurrentUser,
): Promise<{ token: QrTokenRow | null; url: string | null }> {
  const existing = await getActiveQrForTable(service, tableId);
  if (existing) return { token: existing, url: null };

  const token = generateToken();
  const { data, error } = await service
    .from("qr_tokens")
    .insert({
      organization_id: orgId,
      outlet_id: outletId,
      table_id: tableId,
      token,
      status: "active",
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  await recordAudit(service, {
    organizationId: orgId,
    actorUserId: user.id,
    action: "qr.generated",
    resourceType: "qr_tokens",
    resourceId: data.id,
    metadata: { table_id: tableId },
  });
  return { token: data as QrTokenRow, url: null };
}

export async function revokeQrToken(
  service: SupabaseClient,
  orgId: string,
  qrTokenId: string,
  user: CurrentUser,
): Promise<QrTokenRow | null> {
  const { data, error } = await service
    .from("qr_tokens")
    .update({ status: "revoked", revoked_at: new Date().toISOString() })
    .eq("id", qrTokenId)
    .eq("organization_id", orgId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  await recordAudit(service, {
    organizationId: orgId,
    actorUserId: user.id,
    action: "qr.revoked",
    resourceType: "qr_tokens",
    resourceId: qrTokenId,
  });
  return data as QrTokenRow;
}

export async function regenerateQrToken(
  service: SupabaseClient,
  orgId: string,
  outletId: string,
  tableId: string,
  user: CurrentUser,
): Promise<QrTokenRow | null> {
  // Revoke the active token (if any), then issue a fresh one.
  await service
    .from("qr_tokens")
    .update({ status: "revoked", revoked_at: new Date().toISOString() })
    .eq("table_id", tableId)
    .eq("organization_id", orgId)
    .eq("status", "active");

  const fresh = generateToken();
  const { data, error } = await service
    .from("qr_tokens")
    .insert({
      organization_id: orgId,
      outlet_id: outletId,
      table_id: tableId,
      token: fresh,
      status: "active",
      regenerated_at: new Date().toISOString(),
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  await recordAudit(service, {
    organizationId: orgId,
    actorUserId: user.id,
    action: "qr.regenerated",
    resourceType: "qr_tokens",
    resourceId: data.id,
    metadata: { table_id: tableId },
  });
  return data as QrTokenRow;
}

export type QrLookupResult =
  | { ok: true; outlet: { slug: string; name: string; isActive: boolean }; table: { number: string; displayName: string | null; status: string }; qr: QrTokenRow }
  | { ok: false; reason: "not_found" | "revoked" | "outlet_inactive" };

export async function lookupQr(
  service: SupabaseClient,
  outletSlug: string,
  token: string,
): Promise<QrLookupResult> {
  const { data: qr, error } = await service
    .from("qr_tokens")
    .select(
      "id, organization_id, outlet_id, table_id, token, status, activated_at, revoked_at, regenerated_at, created_at",
    )
    .eq("token", token)
    .maybeSingle();
  if (error || !qr) return { ok: false, reason: "not_found" };

  if (qr.status !== "active") return { ok: false, reason: "revoked" };

  const { data: outlet } = await service
    .from("outlets")
    .select("id, slug, name, is_active")
    .eq("id", qr.outlet_id)
    .eq("slug", outletSlug)
    .maybeSingle();
  if (!outlet || outlet.slug !== outletSlug) {
    return { ok: false, reason: "not_found" };
  }
  if (!outlet.is_active) return { ok: false, reason: "outlet_inactive" };

  const { data: table } = await service
    .from("tables")
    .select("id, table_number, display_name, status, is_active")
    .eq("id", qr.table_id)
    .eq("organization_id", qr.organization_id)
    .maybeSingle();
  if (!table || !table.is_active) return { ok: false, reason: "not_found" };

  return {
    ok: true,
    outlet: { slug: outlet.slug, name: outlet.name, isActive: outlet.is_active },
    table: { number: table.table_number, displayName: table.display_name, status: table.status },
    qr: qr as QrTokenRow,
  };
}

export { buildQrUrl };
