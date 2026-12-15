import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const exportSchema = z.object({
  studentId: z.string().min(1),
  format: z.enum(["pdf", "batch"]),
  front: z.string().regex(/^data:image\/png;base64,/).optional(),
  back: z.string().regex(/^data:image\/png;base64,/).optional(),
  studentIds: z.array(z.string().min(1)).max(200).optional(),
});

const CR80_WIDTH_POINTS = 85.6 * 72 / 25.4;
const CR80_HEIGHT_POINTS = 54 * 72 / 25.4;
const A4_WIDTH_POINTS = 595.28;
const A4_HEIGHT_POINTS = 841.89;

function dataUrlBytes(value: string) {
  return Buffer.from(value.slice(value.indexOf(",") + 1), "base64");
}

export async function POST(request: NextRequest) {
  if (!(await verifyCsrf(request))) return NextResponse.json({ error: "Your session expired. Refresh and retry." }, { status: 403 });
  await requireRole(["SUPER_ADMIN", "REGISTRAR", "PRINT_OFFICER"]);
  const input = exportSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Invalid card export request." }, { status: 400 });

  try {
    const pdf = await PDFDocument.create();
    if (input.data.format === "batch") {
      const ids = input.data.studentIds ?? [];
      const students = await prisma.student.findMany({
        where: { id: { in: ids }, deletedAt: null },
        include: { college: true, department: true, program: true },
      });
      const font = await pdf.embedFont(StandardFonts.Helvetica);
      const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
      for (let offset = 0; offset < students.length; offset += 8) {
        const page = pdf.addPage([A4_WIDTH_POINTS, A4_HEIGHT_POINTS]);
        const chunk = students.slice(offset, offset + 8);
        chunk.forEach((student, index) => {
          const row = Math.floor(index / 2);
          const column = index % 2;
          const x = 40 + column * (CR80_WIDTH_POINTS + 42);
          const y = A4_HEIGHT_POINTS - 55 - row * (CR80_HEIGHT_POINTS + 42);
          page.drawRectangle({ x, y: y - CR80_HEIGHT_POINTS, width: CR80_WIDTH_POINTS, height: CR80_HEIGHT_POINTS, borderWidth: 1, borderColor: rgb(0.15, 0.35, 0.25), color: rgb(0.98, 0.99, 0.98) });
          page.drawText("INJIBARA UNIVERSITY", { x: x + 8, y: y - 14, size: 6.5, font: bold, color: rgb(0.09, 0.35, 0.22) });
          page.drawText(`${student.firstName} ${student.middleName} ${student.lastName}`, { x: x + 8, y: y - 31, size: 8, font: bold, color: rgb(0.08, 0.16, 0.12) });
          page.drawText(student.studentNumber, { x: x + 8, y: y - 46, size: 7, font, color: rgb(0.09, 0.35, 0.22) });
          page.drawText(student.college.name, { x: x + 8, y: y - 61, size: 5.8, font });
          page.drawText(student.department.name, { x: x + 8, y: y - 73, size: 5.8, font });
          page.drawText(`Year ${student.studyYear}`, { x: x + 8, y: y - 85, size: 5.8, font });
        });
      }
    } else {
      if (!input.data.front || !input.data.back) {
        return NextResponse.json({ error: "Both rendered card sides are required." }, { status: 400 });
      }
      for (const side of [input.data.front, input.data.back]) {
        const page = pdf.addPage([CR80_WIDTH_POINTS, CR80_HEIGHT_POINTS]);
        const png = await pdf.embedPng(dataUrlBytes(side));
        page.drawImage(png, {
          x: 0,
          y: 0,
          width: CR80_WIDTH_POINTS,
          height: CR80_HEIGHT_POINTS,
        });
      }
    }

    const bytes = await pdf.save();
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${input.data.format === "batch" ? "inu-card-batch" : input.data.studentId}-cr80.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Card PDF export failed", error);
    return NextResponse.json({ error: "The card PDF could not be generated." }, { status: 500 });
  }
}
