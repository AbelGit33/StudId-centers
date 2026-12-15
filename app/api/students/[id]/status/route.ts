import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireCollegeScope, requireRole } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { canTransitionStudentStatus } from "@/lib/student-management";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  if (!(await verifyCsrf(request))) {
    return NextResponse.json({ error: "Your session expired. Refresh the page and try again." }, { status: 403 });
  }

  await requireRole(["SUPER_ADMIN", "REGISTRAR", "COLLEGE_OFFICER"]);
  const { id } = await params;
  const payload = await request.json().catch(() => null);
  const parsed = z.object({ status: z.string() }).safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Choose a valid student status." }, { status: 400 });

  const student = await prisma.student.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, status: true, collegeId: true, studentNumber: true },
  });
  if (!student) return NextResponse.json({ error: "Student record not found." }, { status: 404 });

  const { user } = await requireCollegeScope(student.collegeId);
  if (!canTransitionStudentStatus(student.status, parsed.data.status)) {
    return NextResponse.json({
      error: `Cannot change student status from ${student.status} to ${parsed.data.status}.`,
    }, { status: 409 });
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.student.update({ where: { id }, data: { status: parsed.data.status } });
    await transaction.auditLog.create({
      data: {
        actorId: user.id,
        action: "STUDENT_STATUS_CHANGED",
        targetType: "Student",
        targetId: id,
        details: `${student.status} -> ${parsed.data.status}`,
        createdBy: user.id,
      },
    });
  });

  return NextResponse.json({ status: parsed.data.status });
}
