import { NextRequest, NextResponse } from "next/server";
import { requireCollegeScope } from "@/lib/auth";
import { studentRegistrationSchema } from "@/lib/student-management";
import { findPossibleDuplicates } from "@/lib/student-records";

export async function POST(request: NextRequest) {
  const payload = await request.json().catch(() => null);
  const input = studentRegistrationSchema.safeParse(payload?.student);
  if (!input.success) return NextResponse.json({ duplicates: [] });

  await requireCollegeScope(input.data.collegeId);
  const duplicates = await findPossibleDuplicates(input.data, typeof payload?.excludeId === "string" ? payload.excludeId : undefined);
  return NextResponse.json({ duplicates });
}
