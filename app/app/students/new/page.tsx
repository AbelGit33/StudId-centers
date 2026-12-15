import Link from "next/link";
import { RegistrationWizard } from "@/components/students/registration-wizard";
import { requireCollegeScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Register student" };

export default async function NewStudentPage() {
  const { collegeId } = await requireCollegeScope();
  const colleges = await prisma.college.findMany({
    where: { deletedAt: null, ...(collegeId ? { id: collegeId } : {}) },
    select: { id: true, name: true, code: true, departments: { where: { deletedAt: null }, select: { id: true, name: true, code: true, programs: { where: { deletedAt: null }, select: { id: true, name: true, code: true, durationYears: true } } } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link className="text-sm font-semibold text-primary hover:underline" href="/app/students">← Back to student records</Link>
      <RegistrationWizard colleges={colleges} />
    </div>
  );
}
