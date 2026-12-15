import { createHash } from "node:crypto";
import { hash } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getTrustedClientIp } from "@/lib/client-ip";
import { consumeLoginAttempt } from "@/lib/login-rate-limit";

const resetSchema = z.object({
  token: z.string().min(20).max(256),
  password: z.string()
    .min(12)
    .max(128)
    .regex(/[a-z]/)
    .regex(/[A-Z]/)
    .regex(/[0-9]/)
    .regex(/[^A-Za-z0-9]/),
});

export async function POST(request: NextRequest) {
  const ipLimit = consumeLoginAttempt(getTrustedClientIp(request));
  if (!ipLimit.allowed) return NextResponse.json({ error: "Too many reset attempts. Try again later." }, { status: 429, headers: { "Retry-After": "900" } });
  const input = resetSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Use a strong 12-character password." }, { status: 400 });
  const tokenHash = createHash("sha256").update(input.data.token).digest("hex");
  const record = await prisma.verificationToken.findFirst({
    where: { tokenHash, usedAt: null, deletedAt: null, expiresAt: { gt: new Date() } },
  });
  if (!record?.userId) return NextResponse.json({ error: "This reset link is invalid or expired." }, { status: 400 });
  const passwordHash = await hash(input.data.password, 12);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash, mustChangePassword: false, failedLoginAttempts: 0, lockedUntil: null },
    }),
    prisma.verificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.auditLog.create({
      data: { actorId: record.userId, action: "PASSWORD_RESET_COMPLETED", targetType: "User", targetId: record.userId, createdBy: record.userId },
    }),
  ]);
  return NextResponse.json({ ok: true });
}
