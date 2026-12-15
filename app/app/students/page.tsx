import Link from "next/link";
import { Download, FileUp, Plus, Search } from "lucide-react";
import { StudentRowActions } from "@/components/students/student-row-actions";
import { requireCollegeScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStudentListQuery } from "@/lib/student-query";
import { STUDENT_STATUS_LABELS, STUDENT_STATUSES, type StudentStatus } from "@/lib/roles";

export const metadata = { title: "Student records" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function toSearchParams(input: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    if (typeof value === "string") params.set(key, value);
  }
  return params;
}

export default async function StudentsPage({ searchParams }: Props) {
  const rawParams = await searchParams;
  const params = toSearchParams(rawParams);
  const { user, collegeId: scopedCollegeId } = await requireCollegeScope(params.get("college"));
  const { where, orderBy, query, collegeId, departmentId, year, status, sort, direction, page, pageSize } =
    getStudentListQuery(params, scopedCollegeId);

  const [students, total, colleges, departments] = await Promise.all([
    prisma.student.findMany({
      where,
      include: { college: true, department: true, program: true },
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.student.count({ where }),
    prisma.college.findMany({
      where: { deletedAt: null, ...(scopedCollegeId ? { id: scopedCollegeId } : {}) },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.department.findMany({
      where: { deletedAt: null, ...(collegeId ? { collegeId } : scopedCollegeId ? { collegeId: scopedCollegeId } : {}) },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentQuery = params.toString();
  const exportParams = new URLSearchParams(params);
  exportParams.delete("page");
  exportParams.delete("pageSize");
  function pageHref(nextPage: number) {
    const next = new URLSearchParams(params);
    next.set("page", String(nextPage));
    return `/app/students?${next.toString()}`;
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="app-eyebrow">{scopedCollegeId ? user.college?.name ?? "MY COLLEGE" : "REGISTRAR OFFICE"}</p>
          <h1 className="app-page-title">Student records</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {scopedCollegeId ? "Search and manage records from your assigned college." : "Search, filter, and manage university student records."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="app-filter-button" href="/api/students/export?format=csv"><Download className="mr-2 h-4 w-4" aria-hidden="true" />CSV</Link>
          <Link className="app-filter-button" href="/api/students/export?format=pdf"><Download className="mr-2 h-4 w-4" aria-hidden="true" />PDF</Link>
          <Link className="app-filter-button" href="/app/students/import"><FileUp className="mr-2 h-4 w-4" aria-hidden="true" />Import</Link>
          <Link className="app-filter-button" href="/app/students/new"><Plus className="mr-2 h-4 w-4" aria-hidden="true" />Register student</Link>
        </div>
      </div>

      <form className="app-panel grid gap-4 sm:grid-cols-2 xl:grid-cols-6" method="get">
        <label className="sm:col-span-2">
          <span className="form-label">Search</span>
          <span className="relative mt-2 block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input className="form-input !pl-10" defaultValue={query} name="q" placeholder="Student ID or name" />
          </span>
        </label>
        <label>
          <span className="form-label">College</span>
          <select className="form-input mt-2" defaultValue={scopedCollegeId ?? collegeId ?? ""} name="college" disabled={Boolean(scopedCollegeId)}>
            <option value="">All colleges</option>
            {colleges.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        {scopedCollegeId && <input name="college" type="hidden" value={scopedCollegeId} />}
        <label>
          <span className="form-label">Department</span>
          <select className="form-input mt-2" defaultValue={departmentId ?? ""} name="department">
            <option value="">All departments</option>
            {departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label>
          <span className="form-label">Study year</span>
          <select className="form-input mt-2" defaultValue={year > 0 ? String(year) : ""} name="year">
            <option value="">All years</option>
            {Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>Year {index + 1}</option>)}
          </select>
        </label>
        <label>
          <span className="form-label">Status</span>
          <select className="form-input mt-2" defaultValue={status ?? ""} name="status">
            <option value="">All statuses</option>
            {STUDENT_STATUSES.map((item) => <option key={item} value={item}>{STUDENT_STATUS_LABELS[item]}</option>)}
          </select>
        </label>
        <label>
          <span className="form-label">Sort by</span>
          <select className="form-input mt-2" defaultValue={sort} name="sort">
            <option value="lastName">Last name</option>
            <option value="firstName">First name</option>
            <option value="studentNumber">Student ID</option>
            <option value="admissionYear">Admission year</option>
            <option value="studyYear">Study year</option>
            <option value="createdAt">Date added</option>
          </select>
        </label>
        <label>
          <span className="form-label">Direction</span>
          <select className="form-input mt-2" defaultValue={direction} name="direction">
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </label>
        <input name="pageSize" type="hidden" value={pageSize} />
        <button className="app-filter-button self-end" type="submit">Apply filters</button>
      </form>

      <section className="app-panel overflow-hidden !p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="font-semibold text-foreground">Student directory</h2>
            <p className="mt-1 text-xs text-muted-foreground">{total} records · page {page} of {totalPages}</p>
          </div>
          <div className="flex gap-2">
            <Link className="text-xs font-semibold text-primary hover:underline" href={`/api/students/export?${new URLSearchParams(exportParams).toString()}&format=csv`}>Export filtered CSV</Link>
            <Link className="text-xs font-semibold text-primary hover:underline" href={`/api/students/export?${new URLSearchParams(exportParams).toString()}&format=pdf`}>Export filtered PDF</Link>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="student-table min-w-[900px]">
            <thead>
              <tr><th>Student</th><th>College / department</th><th>Program / year</th><th>Status</th><th className="text-right">Actions</th></tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td>
                    <p className="font-semibold text-foreground">{student.firstName} {student.middleName} {student.lastName}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{student.firstNameAm} {student.middleNameAm} {student.lastNameAm}</p>
                    <p className="mt-1 text-xs font-medium text-primary">{student.studentNumber}</p>
                  </td>
                  <td>
                    <p className="text-sm text-foreground">{student.college.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{student.department.name}</p>
                  </td>
                  <td>
                    <p className="text-sm text-foreground">{student.program.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Year {student.studyYear} · admitted {student.admissionYear}</p>
                  </td>
                  <td><span className={`status-pill status-${student.status.toLowerCase()}`}>{STUDENT_STATUS_LABELS[student.status as StudentStatus] ?? student.status}</span></td>
                  <td><StudentRowActions id={student.id} studentNumber={student.studentNumber} canSuspend={student.status === "ACTIVE"} /></td>
                </tr>
              ))}
              {!students.length && <tr><td className="py-12 text-center text-sm text-muted-foreground" colSpan={5}>No student records match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4">
          <p className="text-xs text-muted-foreground">Showing {total ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, total)} of {total}</p>
          <div className="flex gap-2">
            {page > 1 && <Link className="app-filter-button" href={pageHref(page - 1)}>Previous</Link>}
            {page < totalPages && <Link className="app-filter-button" href={pageHref(page + 1)}>Next</Link>}
          </div>
        </div>
        <span className="sr-only">{currentQuery}</span>
      </section>
    </div>
  );
}
