import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  if (!(await verifyCsrf(request))) return NextResponse.json({ error: "Your session expired. Refresh and retry." }, { status: 403 });
  const user = await requireRole(["SUPER_ADMIN", "REGISTRAR"]);
  const now = new Date();
  const in30Days = new Date(now);
  in30Days.setDate(in30Days.getDate() + 30);
  const validitySetting = await prisma.setting.findUnique({ where: { key: "card.validityYears" } });
  const validityYears = Math.max(1, Number(validitySetting?.value ?? "4") || 4);

  const cards = await prisma.idCard.findMany({
    where: { status: "ACTIVE", deletedAt: null, expiresAt: { gte: now, lte: in30Days } },
    select: { id: true, cardNumber: true, studentId: true },
  });
  await prisma.$transaction(async (transaction) => {
    for (const card of cards) {
      const expiresAt = new Date(now);
      expiresAt.setFullYear(expiresAt.getFullYear() + validityYears);
      await transaction.idCard.update({
        where: { id: card.id },
        data: { expiresAt },
      });
      await transaction.idCardEvent.create({
        data: { idCardId: card.id, eventType: "RENEW", description: `Bulk renewed for ${validityYears} year(s).`, createdBy: user.id },
      });
      await transaction.auditLog.create({
        data: { actorId: user.id, createdBy: user.id, action: "ID_CARD_BULK_RENEW", targetType: "IdCard", targetId: card.id, details: `cardNumber=${card.cardNumber}; expires=${expiresAt.toISOString().slice(0, 10)}` },
      });
    }
  });
  return NextResponse.json({ renewed: cards.length });
}
