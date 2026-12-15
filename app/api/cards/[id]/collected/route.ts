import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: RouteContext) {
  if (!(await verifyCsrf(request))) return NextResponse.json({ error: "Your session expired. Refresh and retry." }, { status: 403 });
  const user = await requireRole(["SUPER_ADMIN", "PRINT_OFFICER"]);
  const { id } = await params;
  try {
    const result = await prisma.$transaction(async (transaction) => {
      const card = await transaction.idCard.findFirst({
        where: { id, deletedAt: null },
        include: { student: true },
      });
      if (!card) return { status: 404 as const, error: "Printed card not found." };
      if (card.status !== "PRINTED") return { status: 409 as const, error: "Only a PRINTED card can be marked as collected." };
      const validitySetting = await transaction.setting.findUnique({ where: { key: "card.validityYears" } });
      const validityYears = Math.max(1, Number(validitySetting?.value ?? "4") || 4);
      const issuedAt = card.issuedAt ?? new Date();
      const expiresAt = card.expiresAt ?? new Date(new Date(issuedAt).setFullYear(issuedAt.getFullYear() + validityYears));
      await transaction.idCard.update({
        where: { id: card.id },
        data: { status: "ACTIVE", collectedAt: new Date(), issuedAt, expiresAt },
      });
      await transaction.student.update({
        where: { id: card.studentId },
        data: { status: "ACTIVE" },
      });
      await transaction.auditLog.create({
        data: {
          actorId: user.id,
          createdBy: user.id,
          action: "ID_CARD_COLLECTED",
          targetType: "Student",
          targetId: card.studentId,
          details: `cardNumber=${card.cardNumber}; printBatchId=${card.printBatchId ?? "none"}`,
        },
      });
      return { status: 200 as const, cardNumber: card.cardNumber };
    });
    if (result.status !== 200) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Card collection failed", error);
    return NextResponse.json({ error: "The card could not be marked as collected." }, { status: 500 });
  }
}
