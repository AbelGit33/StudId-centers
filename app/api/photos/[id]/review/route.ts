import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { assertRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };
const reviewSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(500).optional(),
}).refine((value) => value.decision !== "reject" || Boolean(value.reason), {
  path: ["reason"],
  message: "A reason is required when rejecting a photo.",
});

export async function POST(request: NextRequest, { params }: RouteContext) {
  if (!(await verifyCsrf(request))) {
    return NextResponse.json({ error: "Your session expired. Refresh the page and try again." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to review photos." }, { status: 401 });
  try {
    assertRole(user, ["SUPER_ADMIN", "REGISTRAR"]);
  } catch {
    return NextResponse.json({ error: "Only Registrar staff can review photos." }, { status: 403 });
  }
  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Choose approve or reject." }, { status: 400 });
  }

  const { id } = await params;
  const result = await prisma.$transaction(async (transaction) => {
    const photo = await transaction.photo.findFirst({
      where: { id, deletedAt: null },
      include: { student: { include: { user: { select: { id: true } } } } },
    });
    if (!photo) return { status: 404 as const, error: "Photo not found." };
    if (photo.status !== "PENDING_REVIEW" || photo.student.photoStorageKey !== photo.storageKey) {
      return { status: 409 as const, error: "This photo is no longer awaiting review." };
    }

    const approved = parsed.data.decision === "approve";
    await transaction.photo.update({
      where: { id },
      data: {
        status: approved ? "APPROVED" : "REJECTED",
        isApproved: approved,
        approvedAt: approved ? new Date() : null,
        reviewedById: user.id,
        reviewedAt: new Date(),
        reviewReason: approved ? (parsed.data.reason || null) : parsed.data.reason,
      },
    });
    const nextStudentStatus = approved
      ? (photo.student.status === "PENDING_PHOTO" ? "READY_FOR_PRINT" : photo.student.status)
      : "PENDING_PHOTO";
    await transaction.student.update({
      where: { id: photo.studentId },
      data: { status: nextStudentStatus },
    });
    await transaction.auditLog.create({
      data: {
        actorId: user.id,
        createdBy: user.id,
        action: approved ? "STUDENT_PHOTO_APPROVED" : "STUDENT_PHOTO_REJECTED",
        targetType: "Student",
        targetId: photo.studentId,
        details: `photoVersion=${photo.version}${parsed.data.reason ? `; reason=${parsed.data.reason}` : ""}`,
      },
    });
    if (!approved && photo.student.user) {
      await transaction.notification.create({
        data: {
          userId: photo.student.user.id,
          studentId: photo.studentId,
          title: "Photo needs a new submission",
          message: `Your photo (version ${photo.version}) was not approved. Reason: ${parsed.data.reason}. Please upload a new photo.`,
          createdBy: user.id,
        },
      });
    }
    return { status: 200 as const, studentId: photo.studentId, decision: parsed.data.decision };
  });

  if (result.status !== 200) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result);
}
