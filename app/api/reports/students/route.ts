import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { requireCollegeScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const format = searchParams.get("format") === "pdf" ? "pdf" : "csv";
  const collegeParam = searchParams.get("college");
  const status = searchParams.get("status");
  const department = searchParams.get("department");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const { collegeId } = await requireCollegeScope(collegeParam);

  const where: Prisma.StudentWhereInput = {
    deletedAt: null,
    ...(collegeId ? { collegeId } : collegeParam ? { collegeId: collegeParam } : {}),
    ...(department ? { departmentId: department } : {}),
    ...(status ? { status } : {}),
    ...((from || to) ? { createdAt: {
      ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
      ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
    } } : {}),
  };
  const students = await prisma.student.findMany({
    where,
    include: { college: true, department: true, program: true },
    orderBy: { createdAt: "desc" },
    take: 5000,
  });

  if (format === "csv") {
    const header = ["Student Number", "Name", "Amharic Name", "College", "Department", "Program", "Year", "Status", "Created"];
    const rows = students.map((student) => [
      student.studentNumber,
      `${student.firstName} ${student.middleName} ${student.lastName}`,
      `${student.firstNameAm} ${student.middleNameAm} ${student.lastNameAm}`,
      student.college.name,
      student.department.name,
      student.program.name,
      String(student.studyYear),
      student.status,
      student.createdAt.toISOString().slice(0, 10),
    ]);
    const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;
    const csv = [header, ...rows].map((row) => row.map(escape).join(",")).join("\n");
    return new NextResponse(`\ufeff${csv}`, {
      headers: {
        "Content-Type": "text/csv;charset=utf-8",
        "Content-Disposition": 'attachment; filename="inu-student-report.csv"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  for (let offset = 0; offset < Math.max(1, students.length); offset += 28) {
    const page = pdf.addPage([841.89, 595.28]);
    page.drawText("INU Student Report", { x: 40, y: 550, size: 16, font: bold, color: rgb(0.09, 0.35, 0.22) });
    page.drawText(`Generated ${new Date().toISOString().slice(0, 10)} · ${students.length} records`, { x: 40, y: 530, size: 8, font });
    const chunk = students.slice(offset, offset + 28);
    chunk.forEach((student, index) => {
      const y = 500 - index * 16;
      page.drawText(`${student.studentNumber} | ${student.firstName} ${student.lastName} | ${student.college.name} | ${student.status}`, {
        x: 40,
        y,
        size: 7,
        font,
        maxWidth: 760,
      });
    });
  }
  const bytes = await pdf.save();
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="inu-student-report.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}
