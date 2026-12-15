import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionRecord } from "@/lib/session";
import { hashIpAddress, consumeVerificationRateLimit } from "@/lib/verification";
import { getTrustedClientIp } from "@/lib/client-ip";

const manualSchema = z.object({ identifier: z.string().trim().min(3).max(120) });

export async function POST(request: NextRequest) {
  const session = await getSessionRecord();
  if (!session || !["SUPER_ADMIN", "REGISTRAR", "VERIFIER"].includes(session.user.role.key)) {
    return NextResponse.json({ error: "Verifier sign-in required." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const ipAddress = getTrustedClientIp(request);
  const ipAddressHash = hashIpAddress(ipAddress);
  const rateLimit = consumeVerificationRateLimit(ipAddressHash);
  if (!rateLimit.allowed) return NextResponse.json({ error: "Too many verification attempts.", status: "TAMPERED" }, { status: 429, headers: { "Cache-Control": "no-store" } });
  const input = manualSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Enter a valid student ID or card number.", status: "NOT_FOUND" }, { status: 400, headers: { "Cache-Control": "no-store" } });

  const card = await prisma.idCard.findFirst({
    where: {
      deletedAt: null,
      OR: [
        { cardNumber: input.data.identifier },
        { student: { studentNumber: input.data.identifier, deletedAt: null } },
      ],
    },
    include: { student: { include: { college: true, department: true } } },
  });
  let status = "NOT_FOUND";
  if (card) {
    if (card.status === "REVOKED") status = "REVOKED";
    else if (card.status === "LOST") status = "LOST";
    else if (card.student.status === "SUSPENDED") status = "SUSPENDED";
    else if (card.expiresAt && card.expiresAt.getTime() <= Date.now()) status = "EXPIRED";
    else if (["ACTIVE", "PRINTED"].includes(card.status)) status = "VALID";
  }
  await prisma.scanLog.create({
    data: {
      idCardId: card?.id ?? null,
      studentId: card?.studentId ?? null,
      scannedById: session?.user.id ?? null,
      result: status,
      ipAddressHash,
      userAgent: request.headers.get("user-agent") ?? "unknown",
      createdBy: session?.user.id ?? null,
    },
  });
  return NextResponse.json({
    status,
    ...(card ? {
      name: `${card.student.firstName} ${card.student.middleName} ${card.student.lastName}`,
      studentNumber: card.student.studentNumber,
      college: card.student.college.name,
      department: card.student.department.name,
      expiry: card.expiresAt?.toISOString().slice(0, 10) ?? null,
    } : {}),
  }, { headers: { "Cache-Control": "no-store" } });
}
