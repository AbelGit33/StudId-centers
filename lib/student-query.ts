import type { Prisma } from "@prisma/client";
import { STUDENT_STATUSES } from "@/lib/roles";

const sortableFields = ["studentNumber", "firstName", "lastName", "admissionYear", "studyYear", "createdAt"] as const;
export type StudentSortField = (typeof sortableFields)[number];

export function getStudentListQuery(params: URLSearchParams, scopedCollegeId: string | null) {
  const query = params.get("q")?.trim().slice(0, 100);
  const requestedCollege = params.get("college")?.trim();
  const collegeId = scopedCollegeId ?? requestedCollege;
  const departmentId = params.get("department")?.trim();
  const year = Number(params.get("year"));
  const status = params.get("status");
  const statusFilter = typeof status === "string" && (STUDENT_STATUSES as readonly string[]).includes(status)
    ? status
    : undefined;
  const sort = sortableFields.includes(params.get("sort") as StudentSortField)
    ? params.get("sort") as StudentSortField
    : "lastName";
  const direction = params.get("direction") === "desc" ? "desc" : "asc";
  const page = Math.max(1, Math.min(10_000, Number.parseInt(params.get("page") ?? "1", 10) || 1));
  const pageSize = Math.min(100, Math.max(10, Number.parseInt(params.get("pageSize") ?? "25", 10) || 25));

  const where: Prisma.StudentWhereInput = {
    deletedAt: null,
    ...(collegeId ? { collegeId } : {}),
    ...(departmentId ? { departmentId } : {}),
    ...(Number.isInteger(year) && year >= 1 && year <= 12 ? { studyYear: year } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(query ? {
      OR: [
        { studentNumber: { contains: query } },
        { firstName: { contains: query } },
        { middleName: { contains: query } },
        { lastName: { contains: query } },
        { firstNameAm: { contains: query } },
        { middleNameAm: { contains: query } },
        { lastNameAm: { contains: query } },
      ],
    } : {}),
  };

  const orderBy: Prisma.StudentOrderByWithRelationInput[] = [
    { [sort]: direction },
    { studentNumber: "asc" },
  ];

  return { where, orderBy, query, collegeId, departmentId, year, status, sort, direction, page, pageSize };
}

export function appendQueryParameter(source: URLSearchParams, name: string, value: string) {
  const next = new URLSearchParams(source);
  next.set(name, value);
  return next.toString();
}
