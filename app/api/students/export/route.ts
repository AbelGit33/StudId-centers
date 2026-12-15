import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { requireCollegeScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStudentListQuery } from "@/lib/student-query";
import { STUDENT_STATUS_LABELS, type StudentStatus } from "@/lib/roles";

const csvCell = (value: string | number | null | undefined) => {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

export async function GET(request: NextRequest) {
  const { collegeId: scopedCollegeId } = await requireCollegeScope(request.nextUrl.searchParams.get("college"));
  const { where, orderBy } = getStudentListQuery(request.nextUrl.searchParams, scopedCollegeId);
  const students = await prisma.student.findMany({
    where,
    orderBy,
    include: { college: true, department: true, program: true },
    take: 5000,
  });
  const format = request.nextUrl.searchParams.get("format") === "pdf" ? "pdf" : "csv";

  if (format === "csv") {
    const header = [
      "Student ID", "First name", "Father name", "Grandfather name",
      "First name (Amharic)", "Father name (Amharic)", "Grandfather name (Amharic)",
      "Gender", "Date of birth", "Nationality", "Phone", "Email", "Region", "Zone", "Woreda",
      "College", "Department", "Program", "Program level", "Study year", "Semester",
      "Admission year", "Entry type", "Emergency contact", "Emergency phone",
      "Emergency relation", "Blood group", "Status",
    ];
    const rows = students.map((student) => [
      student.studentNumber,
      student.firstName,
      student.middleName,
      student.lastName,
      student.firstNameAm,
      student.middleNameAm,
      student.lastNameAm,
      student.gender,
      student.dateOfBirth?.toISOString().slice(0, 10),
      student.nationality,
      student.phone,
      student.email,
      student.region,
      student.zone,
      student.woreda,
      student.college.name,
      student.department.name,
      student.program.name,
      student.programLevel,
      student.studyYear,
      student.semester,
      student.admissionYear,
      student.entryType,
      student.emergencyName,
      student.emergencyPhone,
      student.emergencyRelation,
      student.bloodGroup,
      STUDENT_STATUS_LABELS[student.status as StudentStatus] ?? student.status,
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    return new NextResponse(`\uFEFF${csv}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="inu-students.csv"',
      },
    });
  }

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const columns = [
    { title: "ID / Name", x: 42, width: 195 },
    { title: "College / Program", x: 242, width: 195 },
    { title: "Year", x: 442, width: 42 },
    { title: "Status", x: 492, width: 85 },
  ];

  for (let offset = 0; offset < students.length || (offset === 0 && !students.length); offset += 24) {
    const page = pdf.addPage([612, 792]);
    page.drawText("Injibara University · Student records", { x: 42, y: 748, size: 15, font: bold, color: rgb(0.08, 0.25, 0.17) });
    page.drawText(`Exported ${new Date().toISOString().slice(0, 10)} · ${students.length} records`, { x: 42, y: 728, size: 8, font });
    for (const column of columns) {
      page.drawText(column.title, { x: column.x, y: 697, size: 8, font: bold });
    }

    students.slice(offset, offset + 24).forEach((student, index) => {
      const y = 677 - index * 25;
      page.drawLine({ start: { x: 42, y: y - 5 }, end: { x: 570, y: y - 5 }, thickness: 0.4, color: rgb(0.85, 0.88, 0.86) });
      page.drawText(student.studentNumber, { x: columns[0]!.x, y, size: 7, font: bold, maxWidth: columns[0]!.width });
      page.drawText(`${student.firstName} ${student.middleName} ${student.lastName}`, { x: columns[0]!.x, y: y - 10, size: 7, font, maxWidth: columns[0]!.width });
      page.drawText(student.college.name, { x: columns[1]!.x, y, size: 7, font: bold, maxWidth: columns[1]!.width });
      page.drawText(student.program.name, { x: columns[1]!.x, y: y - 10, size: 7, font, maxWidth: columns[1]!.width });
      page.drawText(String(student.studyYear), { x: columns[2]!.x, y, size: 8, font });
      page.drawText(STUDENT_STATUS_LABELS[student.status as StudentStatus] ?? student.status, { x: columns[3]!.x, y, size: 7, font, maxWidth: columns[3]!.width });
    });
  }

  return new NextResponse(Buffer.from(await pdf.save()), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="inu-students.pdf"',
    },
  });
}
