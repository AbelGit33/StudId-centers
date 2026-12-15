import type { RoleKey } from "@/lib/roles";

export type Principal = {
  role: { key: string };
  collegeId: string | null;
};

export class ForbiddenError extends Error {
  constructor(message = "You are not allowed to perform this action.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export function assertRole<T extends Principal>(
  principal: T,
  allowedRoles: readonly RoleKey[],
): T {
  if (!allowedRoles.includes(principal.role.key as RoleKey)) {
    throw new ForbiddenError();
  }

  return principal;
}

export function assertCollegeScope<T extends Principal>(
  principal: T,
  requestedCollegeId?: string | null,
): string | null {
  if (principal.role.key !== "COLLEGE_OFFICER") return null;

  if (!principal.collegeId) {
    throw new ForbiddenError("Your account is not assigned to a college.");
  }

  if (requestedCollegeId && requestedCollegeId !== principal.collegeId) {
    throw new ForbiddenError("You can only access students in your assigned college.");
  }

  return principal.collegeId;
}
