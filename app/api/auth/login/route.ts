import { compare } from "bcryptjs";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { writeAudit } from "@/lib/audit";
import { verifyCsrf } from "@/lib/csrf";
import { consumeLoginAttempt } from "@/lib/login-rate-limit";
import { prisma } from "@/lib/prisma";
import { hashSessionToken, SESSION_COOKIE, sessionCookieOptions, SESSION_MAX_AGE_SECONDS } from "@/lib/session";
import { ROLE_HOME } from "@/lib/roles";
import { getTrustedClientIp } from "@/lib/client-ip";
import { hashIpAddress } from "@/lib/verification";

const loginSchema = z.object({
  identifier: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(128),
});

const GENERIC_ERROR = "The sign-in details could not be verified.";

function getClientKey(request: NextRequest) {
  return getTrustedClientIp(request);
}

export async function POST(request: NextRequest) {
  if (!(await verifyCsrf(request))) {
    return NextResponse.json({ error: "Your session expired. Refresh the page and try again." }, { status: 403 });
  }

  const clientKey = getClientKey(request);
  const ipLimit = consumeLoginAttempt(clientKey);
  if (!ipLimit.allowed) {
    await writeAudit(request, { action: "LOGIN_FAILED", details: "reason=rate_limited" });
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait before trying again." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter your university email or student ID and password." }, { status: 400 });
  }

  const normalizedIdentifier = parsed.data.identifier.toLowerCase();
  const user = await prisma.user.findFirst({
    where: {
      deletedAt: null,
      OR: [
        { email: normalizedIdentifier },
        { studentId: parsed.data.identifier.toUpperCase() },
      ],
    },
    include: { role: true, college: true },
  });

  if (!user || !(await compare(parsed.data.password, user.passwordHash))) {
    const now = new Date();
    const accountLocked = user ? Boolean(user.lockedUntil && user.lockedUntil > now) : false;

    if (user && !accountLocked) {
      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: { increment: 1 } },
      });

      const lockAccount = updatedUser.failedLoginAttempts >= 5;
      if (lockAccount) {
        await prisma.user.update({
          where: { id: user.id },
          data: { lockedUntil: new Date(Date.now() + 15 * 60 * 1000) },
        });
      }

      await writeAudit(request, {
        actorId: user.id,
        action: "LOGIN_FAILED",
        targetType: "User",
        targetId: user.id,
        details: lockAccount ? "reason=invalid_credentials; account_locked=true" : "reason=invalid_credentials",
      });
    } else {
      await writeAudit(request, {
        actorId: user?.id,
        action: "LOGIN_FAILED",
        targetType: user ? "User" : undefined,
        targetId: user?.id,
        details: accountLocked ? "reason=account_locked" : "reason=invalid_credentials",
      });
    }

    return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await writeAudit(request, {
      actorId: user.id,
      action: "LOGIN_FAILED",
      targetType: "User",
      targetId: user.id,
      details: "reason=account_locked",
    });
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }

  if (user.lockedUntil) {
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });
  }

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
  const sessionId = randomBytes(16).toString("hex");

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
    }),
    prisma.authSession.create({
      data: {
        id: sessionId,
        tokenHash: hashSessionToken(token),
        userId: user.id,
        expiresAt,
        createdBy: user.id,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "LOGIN_SUCCESS",
        targetType: "User",
        targetId: user.id,
        ipAddress: hashIpAddress(getClientKey(request)),
        userAgent: request.headers.get("user-agent")?.slice(0, 512),
        createdBy: user.id,
      },
    }),
  ]);

  const response = NextResponse.json({
    redirectTo: user.mustChangePassword ? "/change-password" : ROLE_HOME[user.role.key as keyof typeof ROLE_HOME],
    mustChangePassword: user.mustChangePassword,
  });
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return response;
}
