import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireCollegeScope } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { createStudentRecords, findPossibleDuplicates } from "@/lib/student-records";
import { studentRegistrationSchema } from "@/lib/student-management";

export async function POST(request: NextRequest) {
  if (!(await verifyCsrf(request))) {
    return NextResponse.json({ error: "Your session expired. Refresh the page and try again." }, { status: 403 });
  }
  const { user, collegeId: scopedCollegeId } = await requireCollegeScope();
  const payload = await request.json().catch(() => null);
  const parsed = z.object({
    rows: z.array(studentRegistrationSchema).min(1).max(500),
    confirmDuplicates: z.boolean().default(false),
  }).safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "The preview data is no longer valid. Upload the file again." }, { status: 400 });
  }

  if (scopedCollegeId && parsed.data.rows.some((row) => row.collegeId !== scopedCollegeId)) {
    return NextResponse.json({ error: "Your import contains a student outside your assigned college." }, { status: 403 });
  }

  const duplicateRows: Array<{ row: number; studentNumbers: string[] }> = [];
  const seenRecords = new Map<string, number>();
  for (const [index, row] of parsed.data.rows.entries()) {
    const identity = [
      row.firstName,
      row.middleName,
      row.lastName,
      row.dateOfBirth,
      row.phone,
    ].map((value) => value.trim().toLocaleLowerCase()).join("|");
    const previousRow = seenRecords.get(identity);
    if (previousRow) duplicateRows.push({ row: index + 1, studentNumbers: [`another imported row (${previousRow})`] });
    else seenRecords.set(identity, index + 1);

    const duplicates = await findPossibleDuplicates(row);
    if (duplicates.length) duplicateRows.push({ row: index + 1, studentNumbers: duplicates.map((student) => student.studentNumber) });
  }
  if (duplicateRows.length && !parsed.data.confirmDuplicates) {
    return NextResponse.json({ error: "Confirm the possible duplicates before importing.", duplicateRows }, { status: 409 });
  }

  try {
    const students = await createStudentRecords(parsed.data.rows, user.id);
    return NextResponse.json({ importedCount: students.length });
  } catch (error) {
    if (error instanceof Error && error.message.includes("selected college")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
