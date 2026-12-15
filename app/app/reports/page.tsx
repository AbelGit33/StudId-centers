import Link from "next/link";
import { Download } from "lucide-react";
import { requireCollegeScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { STUDENT_STATUSES } from "@/lib/roles";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ReportsPage({ searchParams }: Props) {
  const raw = await searchParams;
  const collegeParam = typeof raw.college === "string" ? raw.college : undefined;
  const department = typeof raw.department === "string" ? raw.department : undefined;
  const status = typeof raw.status === "string" ? raw.status : undefined;
  const from = typeof raw.from === "string" ? raw.from : undefined;
  const to = typeof raw.to === "string" ? raw.to : undefined;
  const { collegeId } = await requireCollegeScope(collegeParam);
  const [colleges, departments, students] = await Promise.all([
    prisma.college.findMany({ where: { deletedAt: null, ...(collegeId ? { id: collegeId } : {}) }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.department.findMany({ where: { deletedAt: null, ...(collegeId ? { collegeId } : collegeParam ? { collegeId: collegeParam } : {}) }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.student.findMany({
      where: {
        deletedAt: null,
        ...(collegeId ? { collegeId } : collegeParam ? { collegeId: collegeParam } : {}),
        ...(department ? { departmentId: department } : {}),
        ...(status ? { status } : {}),
        ...((from || to) ? { createdAt: {
          ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
          ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
        } } : {}),
      },
      include: { college: true, department: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ college: collegeParam, department, status, from, to })) if (value) params.set(key, value);

  return (
    <div className="space-y-7">
      <div>
        <p className="app-eyebrow">REPORTS</p>
        <h1 className="app-page-title">Student reports</h1>
      </div>
      <form className="app-panel grid gap-4 sm:grid-cols-2 xl:grid-cols-6" method="get">
        <label><span className="form-label">College</span><select className="form-input mt-2" name="college" defaultValue={collegeParam ?? ""} disabled={Boolean(collegeId)}><option value="">All colleges</option>{colleges.map((college) => <option key={college.id} value={college.id}>{college.name}</option>)}</select></label>
        {collegeId && <input type="hidden" name="college" value={collegeId} />}
        <label><span className="form-label">Department</span><select className="form-input mt-2" name="department" defaultValue={department ?? ""}><option value="">All departments</option>{departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label><span className="form-label">Status</span><select className="form-input mt-2" name="status" defaultValue={status ?? ""}><option value="">All statuses</option>{STUDENT_STATUSES.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
        <label><span className="form-label">From</span><input className="form-input mt-2" type="date" name="from" defaultValue={from ?? ""} /></label>
        <label><span className="form-label">To</span><input className="form-input mt-2" type="date" name="to" defaultValue={to ?? ""} /></label>
        <button className="app-filter-button self-end" type="submit">Apply filters</button>
      </form>
      <section className="app-panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-semibold text-foreground">Report preview</h2><p className="mt-1 text-sm text-muted-foreground">{students.length} matching records shown</p></div>
          <div className="flex gap-2">
            <Link className="app-filter-button" href={`/api/reports/students?${params}&format=csv`}><Download className="mr-2 h-4 w-4" />CSV</Link>
            <Link className="app-filter-button" href={`/api/reports/students?${params}&format=pdf`}><Download className="mr-2 h-4 w-4" />PDF</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
