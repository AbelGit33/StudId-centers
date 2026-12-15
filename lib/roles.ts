export const ROLE_KEYS = [
  "SUPER_ADMIN",
  "REGISTRAR",
  "PRINT_OFFICER",
  "COLLEGE_OFFICER",
  "VERIFIER",
  "STUDENT",
] as const;

export type RoleKey = (typeof ROLE_KEYS)[number];

export const ROLE_NAMES: Record<RoleKey, string> = {
  SUPER_ADMIN: "Super Admin",
  REGISTRAR: "Registrar",
  PRINT_OFFICER: "Print Officer",
  COLLEGE_OFFICER: "College Officer",
  VERIFIER: "Verifier",
  STUDENT: "Student",
};

export const ROLE_HOME: Record<RoleKey, string> = {
  SUPER_ADMIN: "/app/admin",
  REGISTRAR: "/app/students",
  PRINT_OFFICER: "/app/print-queue",
  COLLEGE_OFFICER: "/app/college",
  VERIFIER: "/app/verify",
  STUDENT: "/app/student",
};

export const STUDENT_STATUSES = [
  "DRAFT",
  "REGISTERED",
  "PENDING_PHOTO",
  "READY_FOR_PRINT",
  "PRINTED",
  "ACTIVE",
  "SUSPENDED",
  "REJECTED",
  "GRADUATED",
] as const;

export type StudentStatus = (typeof STUDENT_STATUSES)[number];

export const STUDENT_STATUS_LABELS: Record<StudentStatus, string> = {
  DRAFT: "Draft",
  REGISTERED: "Registered",
  PENDING_PHOTO: "Photo pending",
  READY_FOR_PRINT: "Ready for print",
  PRINTED: "Printed",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  REJECTED: "Rejected",
  GRADUATED: "Graduated",
};
