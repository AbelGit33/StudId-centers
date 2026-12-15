import type { RoleKey } from "@/lib/roles";

export type AppNavItem = {
  href: string;
  label: string;
  roles: readonly RoleKey[];
};

const staffRoles = ["SUPER_ADMIN", "REGISTRAR", "PRINT_OFFICER", "COLLEGE_OFFICER", "VERIFIER"] as const;
const adminRoles = ["SUPER_ADMIN"] as const;
const registrarRoles = ["SUPER_ADMIN", "REGISTRAR"] as const;
const collegeRoles = ["SUPER_ADMIN", "REGISTRAR", "COLLEGE_OFFICER"] as const;
const printRoles = ["SUPER_ADMIN", "PRINT_OFFICER"] as const;
const verifyRoles = ["SUPER_ADMIN", "VERIFIER"] as const;

export const APP_NAVIGATION: readonly AppNavItem[] = [
  { href: "/app/admin", label: "Overview", roles: adminRoles },
  { href: "/app/admin/users", label: "User management", roles: adminRoles },
  { href: "/app/reports", label: "Reports", roles: ["SUPER_ADMIN", "REGISTRAR", "COLLEGE_OFFICER"] as const },
  { href: "/app/audit", label: "Audit log", roles: ["SUPER_ADMIN", "REGISTRAR"] as const },
  { href: "/app/students", label: "Student records", roles: registrarRoles },
  { href: "/app/photos", label: "Photo approvals", roles: registrarRoles },
  { href: "/app/replacements", label: "Replacement requests", roles: registrarRoles },
  { href: "/app/college", label: "My college", roles: ["COLLEGE_OFFICER"] as const },
  { href: "/app/students", label: "College students", roles: ["COLLEGE_OFFICER"] as const },
  { href: "/app/print-queue", label: "Print queue", roles: printRoles },
  { href: "/app/settings/cards", label: "Card settings", roles: ["SUPER_ADMIN", "REGISTRAR"] as const },
  { href: "/app/verify", label: "Verify ID", roles: verifyRoles },
  { href: "/scan", label: "QR scanner", roles: ["SUPER_ADMIN", "REGISTRAR", "VERIFIER"] as const },
  { href: "/app/student", label: "My ID", roles: ["STUDENT"] as const },
  { href: "/app/college", label: "Colleges", roles: adminRoles },
  { href: "/app/college", label: "College directory", roles: ["REGISTRAR"] as const },
];

export function getNavigationForRole(roleKey: string) {
  return APP_NAVIGATION.filter((item) => item.roles.includes(roleKey as RoleKey));
}

export function getRoleLabel(roleKey: string) {
  const labels: Record<RoleKey, string> = {
    SUPER_ADMIN: "Super Admin",
    REGISTRAR: "Registrar",
    PRINT_OFFICER: "Print Officer",
    COLLEGE_OFFICER: "College Officer",
    VERIFIER: "Verifier",
    STUDENT: "Student",
  };
  return labels[roleKey as RoleKey] ?? "University user";
}

export const staffRoleKeys = staffRoles;
