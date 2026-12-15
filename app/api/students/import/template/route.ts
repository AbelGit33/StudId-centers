import { NextRequest, NextResponse } from "next/server";
import { requireCollegeScope } from "@/lib/auth";
import { STUDENT_IMPORT_HEADERS } from "@/lib/student-import";
import { createXlsxTemplate } from "@/lib/xlsx";

export async function GET(request: NextRequest) {
  await requireCollegeScope();
  const format = request.nextUrl.searchParams.get("format") === "xlsx" ? "xlsx" : "csv";
  const examples = [
    "Hana,Mekonnen,Bekele,ሀና,መኮንን,በቀለ,FEMALE,2004-01-15,Ethiopian,+251911000001,hana@example.edu.et,Amhara,Awi,Injibara,AGR,AGR-CRP,AGR-CRP-1,UNDERGRADUATE,1,1,2026,REGULAR,Abebe Bekele,+251911000002,Father,O+",
  ];

  if (format === "csv") {
    const content = [STUDENT_IMPORT_HEADERS.join(","), ...examples].join("\r\n");
    return new NextResponse(content, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="inu-student-import-template.csv"',
      },
    });
  }

  const buffer = createXlsxTemplate(STUDENT_IMPORT_HEADERS, examples[0]?.split(",") ?? []);
  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="inu-student-import-template.xlsx"',
    },
  });
}
