"use server";

import { tableSchema, tableUpdateSchema } from "@/lib/validation/schemas";
import { createTable, updateTable, setTableActive } from "@/lib/services/tables";
import { guardedAction, type ActionResult } from "./helpers";

export async function createTableAction(
  rawInput: unknown,
  outletId: string,
): Promise<ActionResult<{ id: string; table_number: string }>> {
  let parsed;
  try {
    parsed = tableSchema.parse(rawInput);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid input" };
  }

  return guardedAction(
    { permission: "table.manage" },
    async ({ user, org, service }) => {
      const table = await createTable(service, org.id, outletId, user, parsed);
      return { id: table.id, table_number: table.table_number };
    },
  );
}

export async function updateTableAction(
  rawInput: unknown,
  tableId: string,
): Promise<ActionResult<{ id: string; table_number: string }>> {
  let parsed;
  try {
    parsed = tableUpdateSchema.parse(rawInput);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid input" };
  }

  return guardedAction(
    { permission: "table.manage" },
    async ({ org, service }) => {
      const table = await updateTable(service, org.id, tableId, parsed);
      if (!table) throw new Error("Table not found");
      return { id: table.id, table_number: table.table_number };
    },
  );
}

export async function setTableActiveAction(
  tableId: string,
  isActive: boolean,
): Promise<ActionResult<{ id: string; is_active: boolean }>> {
  return guardedAction(
    { permission: "table.manage" },
    async ({ org, service }) => {
      const table = await setTableActive(service, org.id, tableId, isActive);
      if (!table) throw new Error("Table not found");
      return { id: table.id, is_active: table.is_active };
    },
  );
}
