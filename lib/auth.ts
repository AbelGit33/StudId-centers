import "server-only";

import { redirect } from "next/navigation";
import { getSessionRecord } from "@/lib/session";
import { assertCollegeScope, assertRole, type Principal } from "@/lib/rbac";
import type { RoleKey } from "@/lib/roles";

export async function getCurrentUser() {
  const session = await getSessionRecord();
  return session?.user ?? null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole<const T extends readonly RoleKey[]>(allowedRoles: T) {
  const user = await requireUser();
  try {
    return assertRole(user, allowedRoles);
  } catch {
    redirect("/403");
  }
}

export async function requireCollegeScope(requestedCollegeId?: string | null) {
  const user = await requireRole([
    "SUPER_ADMIN",
    "REGISTRAR",
    "COLLEGE_OFFICER",
  ] as const);

  try {
    const collegeId = assertCollegeScope(user as Principal, requestedCollegeId);
    return { user, collegeId };
  } catch {
    redirect("/403");
  }
}
