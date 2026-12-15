import Link from "next/link";
import { ArrowRight, Building2, GraduationCap, Users } from "lucide-react";
import { requireCollegeScope, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { STUDENT_STATUS_LABELS, STUDENT_STATUSES, type StudentStatus } from "@/lib/roles";

export const metadata = { title: "College workspace" };

export default async function CollegePage() {
  const { user, collegeId } = await requireCollegeScope();
  await requireRole(["SUPER_ADMIN", "REGISTRAR", "COLLEGE_OFFICER"]);

  const colleges = await prisma.college.findMany({
    where: {
      deletedAt: null,
      ...(collegeId ? { id: collegeId } : {}),
    },
    include: {
      _count: { select: { departments: true, students: true } },
      departments: { where: { deletedAt: null }, select: { name: true, nameAm: true } },
    },
    orderBy: { name: "asc" },
  });

  const studentCounts = await prisma.student.groupBy({
    by: ["status"],
    where: {
      deletedAt: null,
      ...(collegeId ? { collegeId } : {}),
    },
    _count: { _all: true },
  });
  const totalStudents = studentCounts.reduce((sum, item) => sum + item._count._all, 0);
  const totalDepartments = colleges.reduce((sum, college) => sum + college._count.departments, 0);

  return (
    <div className="space-y-7">
      <div>
        <p className="app-eyebrow">ACADEMIC STRUCTURE</p>
        <h1 className="app-page-title">{collegeId ? "My college" : "College directory"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {collegeId ? `Overview for ${user.college?.name ?? "your assigned college"}.` : "University colleges and student enrollment overview."}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="app-stat-card"><span className="app-stat-icon"><Building2 className="h-5 w-5" /></span><p className="mt-5 text-3xl font-semibold text-foreground">{colleges.length}</p><p className="mt-1 text-sm text-muted-foreground">Colleges in scope</p></div>
        <div className="app-stat-card"><span className="app-stat-icon"><Users className="h-5 w-5" /></span><p className="mt-5 text-3xl font-semibold text-foreground">{totalStudents}</p><p className="mt-1 text-sm text-muted-foreground">Student profiles</p></div>
        <div className="app-stat-card"><span className="app-stat-icon"><GraduationCap className="h-5 w-5" /></span><p className="mt-5 text-3xl font-semibold text-foreground">{totalDepartments}</p><p className="mt-1 text-sm text-muted-foreground">Departments in scope</p></div>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        {colleges.map((college) => (
          <article className="app-panel" key={college.id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">{college.code}</p>
                <h2 className="mt-2 text-lg font-semibold text-foreground">{college.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{college.nameAm}</p>
              </div>
              <span className="app-stat-icon"><Building2 className="h-5 w-5" /></span>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="app-meta-pill">{college._count.departments} departments</span>
              <span className="app-meta-pill">{college._count.students} students</span>
            </div>
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Departments</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {college.departments.map((department) => <span className="app-meta-pill" key={department.name}>{department.name}</span>)}
              </div>
            </div>
            <Link className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary" href={`/app/students${collegeId ? "" : `?college=${encodeURIComponent(college.id)}`}`}>
              View student records <ArrowRight className="h-4 w-4" />
            </Link>
          </article>
        ))}
      </div>
      {studentCounts.length > 0 && (
        <section className="app-panel">
          <h2 className="text-lg font-semibold text-foreground">Students by status</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {STUDENT_STATUSES.map((status) => {
              const count = studentCounts.find((item) => item.status === status)?._count._all ?? 0;
              return <span className="app-meta-pill" key={status}>{STUDENT_STATUS_LABELS[status as StudentStatus]}: {count}</span>;
            })}
          </div>
        </section>
      )}
    </div>
  );
}
