"use server";

import { setRolePermissions, createRole } from "@/lib/services/roles";
import { guardedAction, type ActionResult } from "./helpers";

export async function setRolePermissionsAction(
  roleId: string,
  permissionKeys: string[],
): Promise<ActionResult<{ roleId: string }>> {
  return guardedAction(
    { permission: "roles.manage" },
    async ({ org, service }) => {
      await setRolePermissions(service, org.id, roleId, permissionKeys);
      return { roleId };
    },
  );
}

export async function createRoleAction(
  name: string,
  description?: string,
): Promise<ActionResult<{ roleId: string }>> {
  if (!name || name.trim().length < 2) {
    return { ok: false, error: "Role name must be at least 2 characters" };
  }
  return guardedAction(
    { permission: "roles.manage" },
    async ({ org, service }) => {
      const role = await createRole(service, org.id, name, description);
      if (!role) throw new Error("Role could not be created");
      return { roleId: role.id };
    },
  );
}
