import { NextRequest, NextResponse } from "next/server";
import { requireCollegeScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readStudentImport, type ImportedStudentRow } from "@/lib/student-import";
import { findPossibleDuplicates } from "@/lib/student-records";
import { studentRegistrationSchema } from "@/lib/student-management";

export async function POST(request: NextRequest) {
  const { collegeId: scopedCollegeId } = await requireCollegeScope();
  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a CSV or XLSX file." }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "The import file must be 5 MB or smaller." }, { status: 413 });

  let rows: ImportedStudentRow[];
  try {
    rows = await readStudentImport(Buffer.from(await file.arrayBuffer()), file.name);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "The file could not be read." }, { status: 400 });
  }

  const preview = [];
  const seenIdentities = new Map<string, number>();
  const seenEmails = new Map<string, number>();
  for (const row of rows) {
    if (!row.data) {
      preview.push(row);
      continue;
    }

    const raw = row.data;
    const collegeCode = String(raw.collegeCode ?? "").trim();
    const departmentCode = String(raw.departmentCode ?? "").trim();
    const programCode = String(raw.programCode ?? "").trim();
    const college = await prisma.college.findFirst({
      where: { code: collegeCode, deletedAt: null },
      select: { id: true },
    });
    const department = college ? await prisma.department.findFirst({
      where: { code: departmentCode, collegeId: college.id, deletedAt: null },
      select: { id: true },
    }) : null;
    const program = department ? await prisma.program.findFirst({
      where: { code: programCode, departmentId: department.id, deletedAt: null },
      select: { id: true },
    }) : null;

    if (!college) row.errors.push(`Unknown college code: ${collegeCode || "(blank)"}.`);
    if (college && !department) row.errors.push(`Department ${departmentCode || "(blank)"} is not in college ${collegeCode}.`);
    if (department && !program) row.errors.push(`Program ${programCode || "(blank)"} is not in department ${departmentCode}.`);
    if (scopedCollegeId && college?.id !== scopedCollegeId) row.errors.push("College is outside your assigned scope.");

    if (!college || !department || !program || row.errors.length) {
      preview.push(row);
      continue;
    }

    const parsed = studentRegistrationSchema.safeParse({
      ...raw,
      collegeId: college.id,
      departmentId: department.id,
      programId: program.id,
    });
    if (!parsed.success) {
      row.errors.push(...parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`));
      preview.push(row);
      continue;
    }

    const identity = [
      parsed.data.firstName,
      parsed.data.middleName,
      parsed.data.lastName,
      parsed.data.dateOfBirth,
      parsed.data.phone,
    ].map((value) => value.trim().toLocaleLowerCase()).join("|");
    const duplicateRow = seenIdentities.get(identity);
    if (duplicateRow) row.warnings.push(`Possible duplicate of row ${duplicateRow} in this file.`);
    else seenIdentities.set(identity, row.rowNumber);

    if (parsed.data.email) {
      const email = parsed.data.email.toLocaleLowerCase();
      const emailRow = seenEmails.get(email);
      if (emailRow) row.errors.push(`Email duplicates row ${emailRow} in this file.`);
      else seenEmails.set(email, row.rowNumber);
      const existingEmail = await prisma.student.findFirst({
        where: { email, deletedAt: null },
        select: { studentNumber: true },
      });
      if (existingEmail) row.errors.push(`Email is already assigned to ${existingEmail.studentNumber}.`);
    }

    const duplicates = await findPossibleDuplicates(parsed.data);
    if (duplicates.length) {
      row.warnings.push(`Possible duplicate of ${duplicates.map((item) => item.studentNumber).join(", ")}.`);
    }
    if (!row.errors.length) row.data = parsed.data;
    preview.push(row);
  }

  return NextResponse.json({
    rows: preview,
    validCount: preview.filter((row) => row.data && row.errors.length === 0).length,
    errorCount: preview.filter((row) => row.errors.length > 0).length,
    warningCount: preview.filter((row) => row.warnings.length > 0).length,
  });
}
