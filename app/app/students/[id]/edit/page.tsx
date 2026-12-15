import Link from "next/link";
import { notFound } from "next/navigation";
import { RegistrationWizard } from "@/components/students/registration-wizard";
import { requireCollegeScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Edit student" };

type Props = { params: Promise<{ id: string }> };

export default async function EditStudentPage({ params }: Props) {
  const { id } = await params;
  const student = await prisma.student.findFirst({ where: { id, deletedAt: null } });
  if (!student) notFound();

  const { collegeId } = await requireCollegeScope(student.collegeId);
  const colleges = await prisma.college.findMany({
    where: { deletedAt: null, ...(collegeId ? { id: collegeId } : {}) },
    select: { id: true, name: true, code: true, departments: { where: { deletedAt: null }, select: { id: true, name: true, code: true, programs: { where: { deletedAt: null }, select: { id: true, name: true, code: true, durationYears: true } } } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link className="text-sm font-semibold text-primary hover:underline" href={`/app/students/${id}`}>← Back to student profile</Link>
      <RegistrationWizard
        colleges={colleges}
        studentId={id}
        initial={{
          firstName: student.firstName,
          middleName: student.middleName,
          lastName: student.lastName,
          firstNameAm: student.firstNameAm,
          middleNameAm: student.middleNameAm,
          lastNameAm: student.lastNameAm,
          gender: student.gender,
          dateOfBirth: student.dateOfBirth?.toISOString().slice(0, 10) ?? "",
          nationality: student.nationality,
          phone: student.phone ?? "",
          email: student.email ?? "",
          region: student.region ?? "",
          zone: student.zone ?? "",
          woreda: student.woreda ?? "",
          collegeId: student.collegeId,
          departmentId: student.departmentId,
          programId: student.programId,
          programLevel: student.programLevel,
          studyYear: String(student.studyYear),
          semester: String(student.semester),
          admissionYear: String(student.admissionYear),
          entryType: student.entryType,
          emergencyName: student.emergencyName ?? "",
          emergencyPhone: student.emergencyPhone ?? "",
          emergencyRelation: student.emergencyRelation ?? "",
          bloodGroup: student.bloodGroup ?? "",
          photoStorageKey: student.photoStorageKey ?? "",
        }}
      />
    </div>
  );
}
