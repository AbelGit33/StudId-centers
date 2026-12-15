import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import nodemailer from "nodemailer";
import { getAppUrl } from "@/lib/app-url";
import { prisma } from "@/lib/prisma";
import { getTrustedClientIp } from "@/lib/client-ip";
import { consumeLoginAttempt } from "@/lib/login-rate-limit";

const forgotSchema = z.object({ identifier: z.string().trim().min(3).max(254) });

export async function POST(request: NextRequest) {
  const ipLimit = consumeLoginAttempt(getTrustedClientIp(request));
  if (!ipLimit.allowed) return NextResponse.json({ error: "Too many recovery attempts. Try again later." }, { status: 429, headers: { "Retry-After": "900" } });
  const input = forgotSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Enter your university email or student ID." }, { status: 400 });
  const identifier = input.data.identifier.toLowerCase();
  const user = await prisma.user.findFirst({
    where: { deletedAt: null, OR: [{ email: identifier }, { studentId: input.data.identifier.toUpperCase() }] },
  });

  if (user) {
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await prisma.verificationToken.create({
      data: { userId: user.id, identifier: input.data.identifier, tokenHash, expiresAt: new Date(Date.now() + 30 * 60 * 1000) },
    });
    const resetUrl = `${getAppUrl()}/reset-password/${encodeURIComponent(token)}`;
    if (process.env.SMTP_HOST) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? "587"),
        secure: process.env.SMTP_SECURE === "true",
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || "INU ID <no-reply@inu.edu.et>",
        to: user.email ?? undefined,
        subject: "Reset your INU ID password",
        text: `Use this link within 30 minutes: ${resetUrl}`,
        html: `<p>Use this link within 30 minutes:</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      }).catch((error) => console.error("SMTP password reset delivery failed", error));
    } else if (process.env.NODE_ENV === "production") {
      if (!process.env.SMS_WEBHOOK_URL || !user.phone) {
        return NextResponse.json({ error: "Password recovery delivery is not configured." }, { status: 503 });
      }
    } else {
      console.info("[INU ID dev] Password reset link generated.");
    }
    if (process.env.SMS_WEBHOOK_URL && user.phone) {
      await fetch(process.env.SMS_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: user.phone, message: `INU ID password reset: ${resetUrl}` }),
      }).catch((error) => console.error("SMS password reset hook failed", error));
    }
  }

  return NextResponse.json({
    ok: true,
    message: "If the account exists, password recovery instructions have been sent.",
  });
}
