import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { assertRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { generateVerificationToken } from "@/lib/verification";

type RouteContext = { params: Promise<{ id: string }> };
const reviewSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  reviewNote: z.string().trim().max(1000).optional(),
}).refine((value) => value.decision !== "reject" || Boolean(value.reviewNote), {
  message: "A rejection reason is required.",
  path: ["reviewNote"],
});

export async function POST(routeRequest: NextRequest, { params }: RouteContext) {
  if (!(await verifyCsrf(routeRequest))) return NextResponse.json({ error: "Your session expired. Refresh and retry." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to review replacement requests." }, { status: 401 });
  try {
    assertRole(user, ["SUPER_ADMIN", "REGISTRAR"]);
  } catch {
    return NextResponse.json({ error: "Registrar access required." }, { status: 403 });
  }
  const input = reviewSchema.safeParse(await routeRequest.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message ?? "Choose approve or reject." }, { status: 400 });
  const { id } = await params;

  const replacementRequest = await prisma.replacementRequest.findFirst({
    where: { id, deletedAt: null },
    include: { student: { include: { user: true } }, idCard: true },
  });
  if (!replacementRequest) return NextResponse.json({ error: "Replacement request not found." }, { status: 404 });
  if (replacementRequest.status !== "PENDING") return NextResponse.json({ error: "This replacement request is already resolved." }, { status: 409 });

  const approved = input.data.decision === "approve";
  const validitySetting = approved
    ? await prisma.setting.findUnique({ where: { key: "card.validityYears" } })
    : null;
  const validityYears = Math.max(1, Number(validitySetting?.value ?? "4") || 4);
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt);
  expiresAt.setFullYear(expiresAt.getFullYear() + validityYears);
  await prisma.$transaction(async (transaction) => {
    await transaction.replacementRequest.update({
      where: { id },
      data: {
        status: approved ? "APPROVED" : "REJECTED",
        reviewedById: user.id,
        reviewedAt: new Date(),
        reviewNote: input.data.reviewNote ?? null,
      },
    });
    if (approved) {
      let card = replacementRequest.idCard;
      if (!card) {
        card = await transaction.idCard.create({
          data: { cardNumber: `ID-${replacementRequest.student.studentNumber}`, studentId: replacementRequest.studentId, status: "PENDING" },
        });
      }
      const generated = generateVerificationToken();
      await transaction.idCard.update({
        where: { id: card.id },
        data: {
          status: "ACTIVE",
          issuedAt,
          expiresAt,
          verificationRandomId: generated.randomId,
          verificationTokenHash: generated.tokenHash,
          verificationTokenIssuedAt: new Date(),
        },
      });
      await transaction.student.update({ where: { id: replacementRequest.studentId }, data: { status: "ACTIVE" } });
      await transaction.idCardEvent.create({
        data: { idCardId: card.id, eventType: "REISSUE", description: `Replacement approved: ${replacementRequest.requestType}. Old verification token invalidated; expires ${expiresAt.toISOString().slice(0, 10)}.`, createdBy: user.id },
      });
    }
    await transaction.notification.create({
      data: {
        userId: replacementRequest.requestedById ?? replacementRequest.student.user?.id ?? user.id,
        studentId: replacementRequest.studentId,
        title: approved ? "Replacement approved" : "Replacement request rejected",
        message: approved
          ? "Your replacement was approved and a new ID card token was issued."
          : `Your replacement request was rejected. Reason: ${input.data.reviewNote ?? "No reason provided."}`,
        createdBy: user.id,
      },
    });
    await transaction.auditLog.create({
      data: {
        actorId: user.id,
        createdBy: user.id,
        action: approved ? "REPLACEMENT_APPROVED" : "REPLACEMENT_REJECTED",
        targetType: "ReplacementRequest",
        targetId: replacementRequest.id,
        details: `requestType=${replacementRequest.requestType}${input.data.reviewNote ? `; reviewNote=${input.data.reviewNote}` : ""}`,
      },
    });
  });
  return NextResponse.json({ ok: true, status: approved ? "APPROVED" : "REJECTED" });
}
