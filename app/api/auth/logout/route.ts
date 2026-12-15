import { NextRequest, NextResponse } from "next/server";
import { writeAudit } from "@/lib/audit";
import { CSRF_COOKIE, verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { getSessionRecord, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import { getTrustedClientIp } from "@/lib/client-ip";
import { hashIpAddress } from "@/lib/verification";

export async function POST(request: NextRequest) {
  if (!(await verifyCsrf(request))) {
    return NextResponse.json({ error: "Your session expired. Refresh the page and try again." }, { status: 403 });
  }

  const session = await getSessionRecord();
  if (session) {
    await prisma.$transaction([
      prisma.authSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          actorId: session.userId,
          action: "LOGOUT",
          targetType: "User",
          targetId: session.userId,
          ipAddress: hashIpAddress(getTrustedClientIp(request)),
          userAgent: request.headers.get("user-agent")?.slice(0, 512),
          createdBy: session.userId,
        },
      }),
    ]);
  }

  const response = NextResponse.json({ redirectTo: "/login" });
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
  response.cookies.set(CSRF_COOKIE, "", {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return response;
}
