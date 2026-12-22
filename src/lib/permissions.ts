/**
 * Mirrors private.role_can() in the database, which is what actually enforces access.
 * This copy only decides what to show. tests/integration/permissions.test.ts keeps them equal.
 */
export const ROLES = ["owner", "admin", "manager", "staff"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "customers.view", "customers.write", "customers.archive",
  "invoices.view", "invoices.write", "invoices.cancel",
  "payments.view", "payments.write", "expenses.view", "expenses.write",
  "reports.view", "activity.view", "team.view", "team.manage", "settings.manage", "workspace.own",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const STAFF: Permission[] = ["customers.view", "customers.write", "invoices.view", "invoices.write", "team.view"];
const MANAGER: Permission[] = [
  ...STAFF, "customers.archive", "invoices.cancel", "payments.view", "payments.write",
  "expenses.view", "expenses.write", "reports.view", "activity.view",
];
const MATRIX: Record<Role, ReadonlySet<Permission>> = {
  owner: new Set(PERMISSIONS),
  admin: new Set(PERMISSIONS.filter((p) => p !== "workspace.own")),
  manager: new Set(MANAGER),
  staff: new Set(STAFF),
};

export const roleCan = (role: Role, permission: Permission) => MATRIX[role].has(permission);

export const ROLE_INFO: Record<Role, { label: string; description: string }> = {
  owner: { label: "Owner", description: "Full access, including admins, ownership and settlement settings." },
  admin: { label: "Admin", description: "Runs the business day to day, manages settings and invites managers and staff." },
  manager: { label: "Manager", description: "Customers, invoices, payments, expenses and reports." },
  staff: { label: "Staff", description: "Adds customers and prepares invoices. No access to payments, expenses or reports." },
};

/** Roles that someone with `role` may hand out or take away. */
export const assignableRoles = (role: Role): Role[] =>
  role === "owner" ? ["admin", "manager", "staff"] : role === "admin" ? ["manager", "staff"] : [];
