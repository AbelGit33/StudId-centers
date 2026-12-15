import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionRecord } from "@/lib/session";
import { consumeVerificationRateLimit, hashIpAddress, verifyTokenSignature, type VerificationStatus } from "@/lib/verification";
import { createSignedPhotoUrl } from "@/lib/photo-storage";
import { getTrustedClientIp } from "@/lib/client-ip";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ token: string }> };

function clientIp(request: NextRequest) {
  return getTrustedClientIp(request);
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { token: encodedToken } = await params;
  const token = decodeURIComponent(encodedToken);
  const ipAddress = clientIp(request);
  const ipAddressHash = hashIpAddress(ipAddress);
  const userAgent = request.headers.get("user-agent") ?? "unknown";
  if (/bot|crawler|spider/i.test(userAgent)) {
    return NextResponse.json({ error: "Automated verification is not allowed.", status: "TAMPERED" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const rateLimit = consumeVerificationRateLimit(ipAddressHash);
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "Too many verification attempts.", status: "TAMPERED" }, { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60" } });
  }

  const parsed = verifyTokenSignature(token);
  let card = null;
  let status: VerificationStatus = "NOT_FOUND";
  if (!parsed) {
    status = "TAMPERED";
  } else {
    card = await prisma.idCard.findFirst({
      where: {
        verificationRandomId: parsed.randomId,
        verificationTokenHash: parsed.tokenHash,
        deletedAt: null,
      },
      include: {
        student: {
          include: {
            college: true,
            department: true,
            program: true,
            photos: { where: { status: "APPROVED", deletedAt: null }, orderBy: { version: "desc" }, take: 1 },
          },
        },
      },
    });
    if (!card) status = "NOT_FOUND";
    else if (card.status === "REVOKED") status = "REVOKED";
    else if (card.status === "LOST") status = "LOST";
    else if (card.student.status === "SUSPENDED") status = "SUSPENDED";
    else if (card.expiresAt && card.expiresAt.getTime() <= Date.now()) status = "EXPIRED";
    else if (!["ACTIVE", "PRINTED"].includes(card.status)) status = "NOT_FOUND";
    else status = "VALID";
  }

  const session = await getSessionRecord();
  const privileged = Boolean(session?.user.role.key && ["SUPER_ADMIN", "REGISTRAR", "VERIFIER"].includes(session.user.role.key));

  if (card) {
    await prisma.scanLog.create({
      data: {
        idCardId: card.id,
        studentId: card.studentId,
        scannedById: session?.user.id ?? null,
        result: status,
        ipAddressHash,
        userAgent,
        createdBy: session?.user.id ?? null,
      },
    });
  } else {
    await prisma.scanLog.create({
      data: { result: status, ipAddressHash, userAgent, createdBy: session?.user.id ?? null },
    });
  }

  const publicData = card ? {
    status,
    name: `${card.student.firstName} ${card.student.middleName} ${card.student.lastName}`,
    nameAm: `${card.student.firstNameAm} ${card.student.middleNameAm} ${card.student.lastNameAm}`,
    studentNumber: card.student.studentNumber,
    college: card.student.college.name,
    department: card.student.department.name,
    expiry: card.expiresAt?.toISOString().slice(0, 10) ?? null,
    photoUrl: card.student.photos[0] ? createSignedPhotoUrl(card.student.photos[0].id) : undefined,
  } : { status };

  if (privileged && card) {
    return NextResponse.json({
      ...publicData,
      authenticated: true,
      program: card.student.program.name,
      studyYear: card.student.studyYear,
      issuedAt: card.issuedAt?.toISOString().slice(0, 10) ?? null,
      cardNumber: card.cardNumber,
      cardStatus: card.status,
      studentStatus: card.student.status,
      phone: card.student.phone,
      email: card.student.email,
    }, { headers: { "Cache-Control": "no-store, private, max-age=0" } });
  }

  return NextResponse.json(publicData, { headers: { "Cache-Control": "no-store, private, max-age=0" } });
}
