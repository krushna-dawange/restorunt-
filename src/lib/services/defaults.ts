/**
 * Default role + permission catalog for new organizations.
 * These are created when an organization is created. They are global
 * permission keys (seeded once per organization, tolerated to be global
 * by the schema, but named per-organization for ownership of the catalog).
 *
 * Permissions are intentionally intentionally strings; permission
 * management is server-side. The frontend only renders what the server
 * authorizes.
 */

export const DEFAULT_PERMISSIONS: Array<{ key: string; category: string; description: string }> = [
  { key: "org.view", category: "organization", description: "View the organization profile" },
  { key: "org.manage", category: "organization", description: "Create, edit and configure the organization" },
  { key: "outlet.view", category: "outlets", description: "View outlet details" },
  { key: "outlet.manage", category: "outlets", description: "Create, edit and activate/deactivate outlets" },
  { key: "staff.view", category: "staff", description: "View staff and memberships" },
  { key: "staff.invite", category: "staff", description: "Invite staff and manage invitations" },
  { key: "staff.update", category: "staff", description: "Change staff roles and outlet assignments" },
  { key: "staff.suspend", category: "staff", description: "Suspend or reactivate staff accounts" },
  { key: "roles.view", category: "roles", description: "View roles and permissions" },
  { key: "roles.manage", category: "roles", description: "Create and configure roles and permissions" },
  { key: "floor.view", category: "floors", description: "View floors and dining areas" },
  { key: "floor.manage", category: "floors", description: "Create, edit and deactivate floors and areas" },
  { key: "table.view", category: "tables", description: "View tables" },
  { key: "table.manage", category: "tables", description: "Create, edit and deactivate tables" },
  { key: "qr.view", category: "qr", description: "View QR codes" },
  { key: "qr.manage", category: "qr", description: "Generate, revoke and regenerate QR codes" },
  { key: "audit.view", category: "audit", description: "View audit logs" },
];

export const DEFAULT_ROLES: Array<{
  name: string;
  description: string;
  permissions: string[];
}> = [
  {
    name: "Owner",
    description: "Full control of the organization",
    permissions: DEFAULT_PERMISSIONS.map((p) => p.key),
  },
  {
    name: "Organization Admin",
    description: "Administers the whole organization",
    permissions: [
      "org.view", "org.manage",
      "outlet.view", "outlet.manage",
      "staff.view", "staff.invite", "staff.update", "staff.suspend",
      "roles.view", "roles.manage",
      "floor.view", "floor.manage",
      "table.view", "table.manage",
      "qr.view", "qr.manage",
      "audit.view",
    ],
  },
  {
    name: "Branch Manager",
    description: "Runs an outlet",
    permissions: [
      "outlet.view", "outlet.manage",
      "staff.view", "staff.update",
      "floor.view", "floor.manage",
      "table.view", "table.manage",
      "qr.view", "qr.manage",
    ],
  },
  {
    name: "Cashier",
    description: "Billing and payments",
    permissions: ["outlet.view", "table.view"],
  },
  {
    name: "Waiter",
    description: "Table and guest service",
    permissions: ["outlet.view", "table.view"],
  },
  {
    name: "Kitchen Staff",
    description: "Kitchen operations",
    permissions: ["outlet.view"],
  },
  {
    name: "Inventory Manager",
    description: "Stock and purchasing",
    permissions: ["outlet.view"],
  },
  {
    name: "Accountant",
    description: "Financial reporting",
    permissions: ["org.view", "outlet.view", "audit.view"],
  },
  {
    name: "Receptionist",
    description: "Hotel front desk",
    permissions: ["outlet.view", "table.view"],
  },
];
