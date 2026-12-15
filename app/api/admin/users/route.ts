import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  action: z.literal("create"),
  email: z.string().email().max(254),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  roleKey: z.enum(["SUPER_ADMIN", "REGISTRAR", "PRINT_OFFICER", "COLLEGE_OFFICER", "VERIFIER"]),
  collegeId: z.string().optional(),
});
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("deactivate"), userId: z.string().min(1) }),
  z.object({ action: z.literal("reactivate"), userId: z.string().min(1) }),
  z.object({ action: z.literal("reset"), userId: z.string().min(1) }),
]);

export async function POST(request: NextRequest) {
  if (!(await verifyCsrf(request))) return NextResponse.json({ error: "Your session expired. Refresh and retry." }, { status: 403 });
  const actor = await requireRole(["SUPER_ADMIN"]);
  const payload = await request.json().catch(() => null);
  const create = createSchema.safeParse(payload);
  if (create.success) {
    if (create.data.roleKey === "COLLEGE_OFFICER" && !create.data.collegeId) {
      return NextResponse.json({ error: "College Officers must be assigned to a college." }, { status: 400 });
    }
    const role = await prisma.role.findUnique({ where: { key: create.data.roleKey } });
    if (!role) return NextResponse.json({ error: "The selected role is not available." }, { status: 400 });
    const existing = await prisma.user.findUnique({ where: { email: create.data.email.toLowerCase() } });
    if (existing) return NextResponse.json({ error: "A user already exists with that email." }, { status: 409 });
    const temporaryPassword = `INU-${randomBytes(6).toString("base64url")}!2026`;
    const passwordHash = await hash(temporaryPassword, 12);
    const user = await prisma.user.create({
      data: {
        email: create.data.email.toLowerCase(),
        passwordHash,
        firstName: create.data.firstName,
        lastName: create.data.lastName,
        firstNameAm: create.data.firstName,
        lastNameAm: create.data.lastName,
        roleId: role.id,
        collegeId: create.data.roleKey === "COLLEGE_OFFICER" ? create.data.collegeId : null,
        mustChangePassword: true,
        createdBy: actor.id,
      },
    });
    await prisma.auditLog.create({
      data: { actorId: actor.id, createdBy: actor.id, action: "USER_CREATED", targetType: "User", targetId: user.id, details: `role=${create.data.roleKey}; collegeId=${create.data.collegeId ?? "none"}` },
    });
    return NextResponse.json({ ok: true, temporaryPassword }, { status: 201 });
  }

  const action = actionSchema.safeParse(payload);
  if (!action.success) return NextResponse.json({ error: "Invalid user management action." }, { status: 400 });
  const user = await prisma.user.findFirst({ where: { id: action.data.userId } });
  if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });
  if (action.data.action === "reset") {
    const temporaryPassword = `INU-${randomBytes(6).toString("base64url")}!2026`;
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hash(temporaryPassword, 12), mustChangePassword: true, failedLoginAttempts: 0, lockedUntil: null },
    });
    await prisma.auditLog.create({
      data: { actorId: actor.id, createdBy: actor.id, action: "USER_PASSWORD_RESET", targetType: "User", targetId: user.id },
    });
    return NextResponse.json({ ok: true, temporaryPassword });
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { deletedAt: action.data.action === "deactivate" ? new Date() : null },
  });
  await prisma.auditLog.create({
    data: { actorId: actor.id, createdBy: actor.id, action: action.data.action === "deactivate" ? "USER_DEACTIVATED" : "USER_REACTIVATED", targetType: "User", targetId: user.id },
  });
  return NextResponse.json({ ok: true });
}
