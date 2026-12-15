import { NextRequest, NextResponse } from "next/server";
import { verifyCsrf } from "@/lib/csrf";
import { requireCollegeScope } from "@/lib/auth";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studentRegistrationSchema } from "@/lib/student-management";
import { buildStudentCreateData } from "@/lib/student-records";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  if (!(await verifyCsrf(request))) {
    return NextResponse.json({ error: "Your session expired. Refresh the page and try again." }, { status: 403 });
  }

  await requireRole(["SUPER_ADMIN", "REGISTRAR", "COLLEGE_OFFICER"]);
  const { id } = await params;
  const current = await prisma.student.findFirst({ where: { id, deletedAt: null } });
  if (!current) return NextResponse.json({ error: "Student record not found." }, { status: 404 });

  const payload = await request.json().catch(() => null);
  const input = studentRegistrationSchema.safeParse(payload?.student);
  if (!input.success) {
    return NextResponse.json({ error: "Please correct the student details.", issues: input.error.issues }, { status: 400 });
  }

  const { user, collegeId } = await requireCollegeScope(current.collegeId);
  if (collegeId && (current.collegeId !== collegeId || input.data.collegeId !== collegeId)) {
    return NextResponse.json({ error: "You can only edit students in your assigned college." }, { status: 403 });
  }

  const duplicates = await prisma.student.findMany({
    where: {
      id: { not: current.id },
      deletedAt: null,
      dateOfBirth: new Date(`${input.data.dateOfBirth}T00:00:00.000Z`),
      phone: input.data.phone,
    },
    select: { id: true, studentNumber: true, firstName: true, middleName: true, lastName: true },
    take: 50,
  });
  const normalized = (value: string) => value.trim().toLocaleLowerCase();
  const samePerson = duplicates.filter((student) =>
    normalized(student.firstName) === normalized(input.data.firstName) &&
    normalized(student.middleName) === normalized(input.data.middleName) &&
    normalized(student.lastName) === normalized(input.data.lastName),
  );
  if (samePerson.length && payload?.confirmDuplicates !== true) {
    return NextResponse.json({ duplicates: samePerson.slice(0, 5) }, { status: 409 });
  }

  const updateData = await buildStudentCreateData(input.data, user.id, current.studentNumber);
  const student = await prisma.$transaction(async (transaction) => {
    const updated = await transaction.student.update({
      where: { id: current.id },
      data: {
        ...updateData,
        status: current.status,
        studentNumber: current.studentNumber,
        userId: current.userId,
        createdBy: current.createdBy,
      },
    });
    await transaction.auditLog.create({
      data: {
        actorId: user.id,
        action: "STUDENT_UPDATED",
        targetType: "Student",
        targetId: updated.id,
        details: `studentNumber=${updated.studentNumber}`,
        createdBy: user.id,
      },
    });
    return updated;
  });

  return NextResponse.json({ id: student.id, studentNumber: student.studentNumber });
}
