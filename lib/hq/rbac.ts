export const ADMIN_ROLES = [
  "founder",
  "finance",
  "operations",
  "growth",
  "viewer",
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export type Permission =
  | "overview:read"
  | "users:read"
  | "users:write"
  | "finance:read"
  | "finance:write"
  | "marketing:read"
  | "marketing:write"
  | "sales:read"
  | "sales:write"
  | "organization:read"
  | "organization:write"
  | "admins:manage";

export const ROLE_META: Record<
  AdminRole,
  { label: string; description: string; badgeClass: string }
> = {
  founder: {
    label: "Founder / Super Admin",
    description: "Full executive access across all modules and admin accounts.",
    badgeClass: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
  },
  finance: {
    label: "Finance & Billing",
    description: "Manage money transactions, invoices, and revenue ledger.",
    badgeClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  },
  operations: {
    label: "Ops & User Support",
    description: "Manage customer plans, storage quotas, and account status.",
    badgeClass: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  },
  growth: {
    label: "Marketing & Sales",
    description: "Manage ad campaigns, attribution, and B2B sales pipeline.",
    badgeClass: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  },
  viewer: {
    label: "Executive Viewer",
    description: "Read-only access to dashboards, analytics, and audit logs.",
    badgeClass: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
  },
};

export const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  founder: [
    "overview:read",
    "users:read",
    "users:write",
    "finance:read",
    "finance:write",
    "marketing:read",
    "marketing:write",
    "sales:read",
    "sales:write",
    "organization:read",
    "organization:write",
    "admins:manage",
  ],
  finance: [
    "overview:read",
    "users:read",
    "finance:read",
    "finance:write",
    "marketing:read",
    "sales:read",
    "organization:read",
  ],
  operations: [
    "overview:read",
    "users:read",
    "users:write",
    "finance:read",
    "marketing:read",
    "sales:read",
    "organization:read",
  ],
  growth: [
    "overview:read",
    "users:read",
    "finance:read",
    "marketing:read",
    "marketing:write",
    "sales:read",
    "sales:write",
    "organization:read",
  ],
  viewer: [
    "overview:read",
    "users:read",
    "finance:read",
    "marketing:read",
    "sales:read",
    "organization:read",
  ],
};

export function isAdminRole(value: unknown): value is AdminRole {
  return (
    typeof value === "string" &&
    ADMIN_ROLES.includes(value as AdminRole)
  );
}

export function getPermissionsForRole(role: AdminRole): Permission[] {
  return ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.viewer;
}

export function hasPermission(role: AdminRole, permission: Permission): boolean {
  return getPermissionsForRole(role).includes(permission);
}
