import { compare, hash } from "bcryptjs";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { writeAudit } from "@/lib/audit";
import { verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { getSessionRecord, SESSION_MAX_AGE_SECONDS } from "@/lib/session";
import { ROLE_HOME } from "@/lib/roles";
import { getTrustedClientIp } from "@/lib/client-ip";
import { hashIpAddress } from "@/lib/verification";

const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string()
    .min(12, "Use at least 12 characters.")
    .max(128, "Use no more than 128 characters.")
    .regex(/[a-z]/, "Include a lowercase letter.")
    .regex(/[A-Z]/, "Include an uppercase letter.")
    .regex(/[0-9]/, "Include a number.")
    .regex(/[^A-Za-z0-9]/, "Include a symbol."),
});

export async function POST(request: NextRequest) {
  if (!(await verifyCsrf(request))) {
    return NextResponse.json({ error: "Your session expired. Refresh the page and try again." }, { status: 403 });
  }

  const session = await getSessionRecord();
  if (!session) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = passwordSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Choose a stronger password." }, { status: 400 });
  }

  if (!(await compare(parsed.data.currentPassword, session.user.passwordHash))) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
  }
  if (parsed.data.currentPassword === parsed.data.newPassword) {
    return NextResponse.json({ error: "Choose a password you have not used for this account." }, { status: 400 });
  }

  const passwordHash = await hash(parsed.data.newPassword, 12);
  const now = new Date();
  await prisma.$transaction([
    prisma.user.update({
      where: { id: session.userId },
      data: { passwordHash, mustChangePassword: false, failedLoginAttempts: 0, lockedUntil: null },
    }),
    prisma.authSession.updateMany({
      where: {
        userId: session.userId,
        id: { not: session.id },
        revokedAt: null,
        deletedAt: null,
      },
      data: { revokedAt: now },
    }),
    prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: "PASSWORD_CHANGED",
        targetType: "User",
        targetId: session.userId,
        ipAddress: hashIpAddress(getTrustedClientIp(request)),
        userAgent: request.headers.get("user-agent")?.slice(0, 512),
        createdBy: session.userId,
      },
    }),
  ]);

  return NextResponse.json({
    redirectTo: ROLE_HOME[session.user.role.key as keyof typeof ROLE_HOME],
    sessionMaxAge: SESSION_MAX_AGE_SECONDS,
  });
}
