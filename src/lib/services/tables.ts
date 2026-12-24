import type { SupabaseClient } from "@supabase/supabase-js";
import { recordAudit } from "./audit";
import type { CurrentUser } from "@/lib/auth/context";
import type { TableInput } from "@/lib/validation/schemas";

export type TableRow = {
  id: string;
  organization_id: string;
  outlet_id: string;
  floor_id: string | null;
  dining_area_id: string | null;
  table_number: string;
  display_name: string | null;
  seating_capacity: number;
  shape: string;
  status: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export async function listTables(service: SupabaseClient, orgId: string, outletId?: string): Promise<TableRow[]> {
  let q = service.from("tables").select("*").eq("organization_id", orgId);
  if (outletId) q = q.eq("outlet_id", outletId);
  const { data, error } = await q.order("table_number", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as TableRow[];
}

export async function getTable(
  service: SupabaseClient,
  orgId: string,
  tableId: string,
): Promise<TableRow | null> {
  const { data, error } = await service
    .from("tables")
    .select("*")
    .eq("id", tableId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as TableRow) ?? null;
}

export async function createTable(
  service: SupabaseClient,
  orgId: string,
  outletId: string,
  user: CurrentUser,
  input: TableInput,
): Promise<TableRow> {
  // Never trust floor/dining-area ids from the client — verify org scope.
  if (input.floor_id) {
    const { data: floor } = await service
      .from("floors")
      .select("id, outlet_id")
      .eq("id", input.floor_id)
      .eq("organization_id", orgId)
      .maybeSingle();
    if (!floor || floor.outlet_id !== outletId) {
      throw new Error("Floor not found in this outlet");
    }
  }
  if (input.dining_area_id) {
    const { data: area } = await service
      .from("dining_areas")
      .select("id, floor_id")
      .eq("id", input.dining_area_id)
      .eq("organization_id", orgId)
      .maybeSingle();
    if (!area) throw new Error("Dining area not found in this organization");
  }

  const { data, error } = await service
    .from("tables")
    .insert({
      organization_id: orgId,
      outlet_id: outletId,
      floor_id: input.floor_id ?? null,
      dining_area_id: input.dining_area_id ?? null,
      table_number: input.table_number.trim().toUpperCase(),
      display_name: input.display_name?.trim() || null,
      seating_capacity: input.seating_capacity,
      shape: input.shape,
      status: input.status ?? "available",
    })
    .select("*")
    .single();
  if (error) {
    if (error.code === "23505") {
      throw new Error(`Table "${input.table_number.trim().toUpperCase()}" already exists in this outlet`);
    }
    throw new Error(error.message);
  }

  await recordAudit(service, {
    organizationId: orgId,
    actorUserId: user.id,
    action: "table.created",
    resourceType: "tables",
    resourceId: data.id,
    metadata: { table_number: data.table_number },
  });
  return data as TableRow;
}

export async function updateTable(
  service: SupabaseClient,
  orgId: string,
  tableId: string,
  input: Partial<TableInput>,
): Promise<TableRow | null> {
  const updates: Record<string, unknown> = {};
  for (const key of ["display_name", "seating_capacity", "shape", "status", "floor_id", "dining_area_id"] as const) {
    if (key in input) updates[key] = input[key];
  }
  if ("table_number" in input && typeof input.table_number === "string") {
    updates.table_number = input.table_number.trim().toUpperCase();
  }
  if ("display_name" in input && input.display_name === "") updates.display_name = null;
  if (Object.keys(updates).length === 0) return getTable(service, orgId, tableId);

  const { data, error } = await service
    .from("tables")
    .update(updates)
    .eq("id", tableId)
    .eq("organization_id", orgId)
    .select("*")
    .single();
  if (error) {
    if (error.code === "23505") {
      throw new Error(`Table "${String(updates.table_number ?? "").toUpperCase()}" already exists in this outlet`);
    }
    throw new Error(error.message);
  }
  return data as TableRow;
}

export async function setTableActive(
  service: SupabaseClient,
  orgId: string,
  tableId: string,
  isActive: boolean,
): Promise<TableRow | null> {
  const { data, error } = await service
    .from("tables")
    .update({ is_active: isActive, status: isActive ? "available" : "unavailable" })
    .eq("id", tableId)
    .eq("organization_id", orgId)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as TableRow;
}

export async function getTableByIdWithinOutlet(
  service: SupabaseClient,
  orgId: string,
  outletId: string,
  tableId: string,
): Promise<TableRow | null> {
  const { data, error } = await service
    .from("tables")
    .select("*")
    .eq("id", tableId)
    .eq("organization_id", orgId)
    .eq("outlet_id", outletId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as TableRow) ?? null;
}
