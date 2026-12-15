import { NextRequest, NextResponse } from "next/server";
import { verifyCsrf } from "@/lib/csrf";
import { requireCollegeScope } from "@/lib/auth";
import { createStudentRecords, findPossibleDuplicates } from "@/lib/student-records";
import { studentRegistrationSchema } from "@/lib/student-management";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  if (!(await verifyCsrf(request))) {
    return NextResponse.json({ error: "Your session expired. Refresh the page and try again." }, { status: 403 });
  }

  const parsedPayload = await request.json().catch(() => null);
  if (parsedPayload?.consentAccepted !== true) {
    return NextResponse.json({ error: "Identity data processing consent is required." }, { status: 400 });
  }
  const input = studentRegistrationSchema.safeParse(parsedPayload?.student);
  if (!input.success) {
    return NextResponse.json({ error: "Please correct the registration details.", issues: input.error.issues }, { status: 400 });
  }

  const { user, collegeId } = await requireCollegeScope(input.data.collegeId);
  if (collegeId && input.data.collegeId !== collegeId) {
    return NextResponse.json({ error: "You can only register students for your assigned college." }, { status: 403 });
  }

  const duplicates = await findPossibleDuplicates(input.data);
  if (duplicates.length && parsedPayload?.confirmDuplicates !== true) {
    return NextResponse.json({ duplicates }, { status: 409 });
  }

  try {
    const [student] = await createStudentRecords([input.data], user.id);
    if (!student) return NextResponse.json({ error: "Student registration could not be completed." }, { status: 500 });
    await prisma.student.update({ where: { id: student.id }, data: { consentAt: new Date() } });
    return NextResponse.json({ id: student.id, studentNumber: student.studentNumber }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("selected college")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
