import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { assertOwnStudentData } from "@/lib/student-ownership";

const profileSchema = z.object({
  phone: z.string().trim().min(7).max(24),
  email: z.string().email().max(254).optional().or(z.literal("")),
  region: z.string().trim().max(100).optional(),
  zone: z.string().trim().max(100).optional(),
  woreda: z.string().trim().max(100).optional(),
  emergencyName: z.string().trim().max(160).optional(),
  emergencyPhone: z.string().trim().max(24).optional(),
  emergencyRelation: z.string().trim().max(80).optional(),
  bloodGroup: z.string().max(3).optional(),
});

export async function PATCH(request: NextRequest) {
  if (!(await verifyCsrf(request))) return NextResponse.json({ error: "Your session expired. Refresh and retry." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user || user.role.key !== "STUDENT") return NextResponse.json({ error: "Student sign-in required." }, { status: 403 });
  const input = profileSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message ?? "Please check the profile fields." }, { status: 400 });
  const student = await prisma.student.findFirst({ where: { userId: user.id, deletedAt: null } });
  if (!student) return NextResponse.json({ error: "Student profile not found." }, { status: 404 });
  try {
    assertOwnStudentData(user.id, student.userId);
  } catch {
    return NextResponse.json({ error: "You can only edit your own profile." }, { status: 403 });
  }
  await prisma.$transaction([
    prisma.student.update({
      where: { id: student.id },
      data: {
        phone: input.data.phone,
        email: input.data.email || null,
        region: input.data.region || null,
        zone: input.data.zone || null,
        woreda: input.data.woreda || null,
        emergencyName: input.data.emergencyName || null,
        emergencyPhone: input.data.emergencyPhone || null,
        emergencyRelation: input.data.emergencyRelation || null,
        bloodGroup: input.data.bloodGroup || null,
      },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: { phone: input.data.phone, email: input.data.email || user.email },
    }),
    prisma.auditLog.create({
      data: { actorId: user.id, createdBy: user.id, action: "STUDENT_PROFILE_UPDATED", targetType: "Student", targetId: student.id },
    }),
  ]);
  return NextResponse.json({ ok: true });
}
