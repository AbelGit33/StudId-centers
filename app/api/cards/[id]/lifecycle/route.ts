import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { issueVerificationToken, reissueVerificationToken } from "@/lib/verification";

type RouteContext = { params: Promise<{ id: string }> };
const lifecycleSchema = z.object({ action: z.enum(["issue", "revoke", "lost", "reissue"]) });

export async function POST(request: NextRequest, { params }: RouteContext) {
  if (!(await verifyCsrf(request))) return NextResponse.json({ error: "Your session expired. Refresh and retry." }, { status: 403 });
  const user = await requireRole(["SUPER_ADMIN", "REGISTRAR"]);
  const input = lifecycleSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Choose an ID card lifecycle action." }, { status: 400 });
  const { id } = await params;

  try {
    if (input.data.action === "reissue") {
      const issued = await reissueVerificationToken(id);
      await prisma.student.update({ where: { id: issued.card.studentId }, data: { status: "ACTIVE" } });
      await prisma.idCardEvent.create({
        data: { idCardId: id, eventType: "REISSUE", description: "Verification token rotated and old token invalidated.", createdBy: user.id },
      });
      await prisma.auditLog.create({
        data: { actorId: user.id, createdBy: user.id, action: "ID_CARD_REISSUE", targetType: "IdCard", targetId: id, details: `cardNumber=${issued.card.cardNumber}; oldToken=invalidated` },
      });
      return NextResponse.json({ ok: true, action: "reissue", status: issued.card.status });
    }

    const card = await prisma.idCard.findFirst({ where: { id, deletedAt: null }, include: { student: true } });
    if (!card) return NextResponse.json({ error: "ID card not found." }, { status: 404 });

    if (input.data.action === "issue") {
      const validitySetting = await prisma.setting.findUnique({ where: { key: "card.validityYears" } });
      const validityYears = Math.max(1, Number(validitySetting?.value ?? "4") || 4);
      const issuedAt = new Date();
      const expiresAt = new Date(issuedAt);
      expiresAt.setFullYear(expiresAt.getFullYear() + validityYears);
      await prisma.idCard.update({
        where: { id },
        data: { status: "ACTIVE", issuedAt, expiresAt },
      });
      const issued = await issueVerificationToken(id, true);
      await prisma.student.update({ where: { id: card.studentId }, data: { status: "ACTIVE" } });
      await prisma.idCardEvent.create({
        data: { idCardId: id, eventType: "ISSUE", description: `Issued for ${validityYears} year(s); expires ${expiresAt.toISOString().slice(0, 10)}.`, createdBy: user.id },
      });
      await prisma.auditLog.create({
        data: { actorId: user.id, createdBy: user.id, action: "ID_CARD_ISSUE", targetType: "IdCard", targetId: id, details: `cardNumber=${card.cardNumber}; expires=${expiresAt.toISOString().slice(0, 10)}` },
      });
      return NextResponse.json({ ok: true, action: "issue", status: issued.card.status });
    }

    const nextStatus = input.data.action === "revoke" ? "REVOKED" : "LOST";
    await prisma.idCard.update({
      where: { id },
      data: {
        status: nextStatus,
        ...(input.data.action === "revoke" ? { revokedAt: new Date() } : {}),
      },
    });
    await prisma.student.update({
      where: { id: card.studentId },
      data: { status: input.data.action === "revoke" ? "SUSPENDED" : card.student.status },
    });
    await prisma.idCardEvent.create({
      data: { idCardId: id, eventType: nextStatus, description: input.data.action === "revoke" ? "Card revoked." : "Card marked lost.", createdBy: user.id },
    });
    await prisma.auditLog.create({
      data: { actorId: user.id, createdBy: user.id, action: `ID_CARD_${nextStatus}`, targetType: "IdCard", targetId: id, details: `cardNumber=${card.cardNumber}` },
    });
    return NextResponse.json({ ok: true, action: input.data.action, status: nextStatus });
  } catch (error) {
    console.error("Card lifecycle action failed", error);
    return NextResponse.json({ error: "The card lifecycle action could not be completed." }, { status: 500 });
  }
}
