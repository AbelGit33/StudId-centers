import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { assertOwnStudentData } from "@/lib/student-ownership";

export const runtime = "nodejs";

const replacementSchema = z.object({
  requestType: z.enum(["LOST", "DAMAGED", "NAME_CHANGE"]),
  reason: z.string().trim().min(10).max(1000),
});

export async function POST(routeRequest: NextRequest) {
  if (!(await verifyCsrf(routeRequest))) return NextResponse.json({ error: "Your session expired. Refresh and retry." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user || user.role.key !== "STUDENT") return NextResponse.json({ error: "Student sign-in required." }, { status: 403 });
  const form = await routeRequest.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Invalid replacement request." }, { status: 400 });
  const input = replacementSchema.safeParse({
    requestType: form.get("requestType"),
    reason: form.get("reason"),
  });
  if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message ?? "Please complete the replacement request." }, { status: 400 });

  const student = await prisma.student.findFirst({
    where: { userId: user.id, deletedAt: null },
    include: { idCards: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!student) return NextResponse.json({ error: "Student profile not found." }, { status: 404 });
  try {
    assertOwnStudentData(user.id, student.userId);
  } catch {
    return NextResponse.json({ error: "You can only submit a request for your own profile." }, { status: 403 });
  }

  let documentStorageKey: string | null = null;
  const document = form.get("document");
  if (document instanceof File) {
    if (document.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Supporting document must be 5 MB or smaller." }, { status: 413 });
    if (!["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(document.type)) {
      return NextResponse.json({ error: "Upload a PDF, JPG, PNG, or WebP supporting document." }, { status: 415 });
    }
    const bytes = Buffer.from(await document.arrayBuffer());
    const pdf = document.type === "application/pdf" && bytes.subarray(0, 4).toString("ascii") === "%PDF";
    const jpeg = document.type === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8;
    const png = document.type === "image/png" && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const webp = document.type === "image/webp" && bytes.toString("ascii", 0, 4) === "RIFF";
    if (!(pdf || jpeg || png || webp)) return NextResponse.json({ error: "Supporting document contents do not match the selected format." }, { status: 415 });
    const extension = document.type === "application/pdf" ? "pdf" : document.type === "image/jpeg" ? "jpg" : document.type === "image/png" ? "png" : "webp";
    documentStorageKey = `private-documents/${student.id}/${randomUUID()}.${extension}`;
    const documentsRoot = path.resolve(
      /* turbopackIgnore: true */ process.env.PRIVATE_DOCUMENTS_DIR
        ?? path.join(process.cwd(), "private-documents"),
    );
    const destination = path.resolve(
      documentsRoot,
      path.relative("private-documents", documentStorageKey),
    );
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, bytes, { flag: "wx" });
  }

  const replacementRequest = await prisma.replacementRequest.create({
    data: {
      studentId: student.id,
      idCardId: student.idCards[0]?.id ?? null,
      requestedById: user.id,
      reason: input.data.reason,
      requestType: input.data.requestType,
      documentStorageKey,
      status: "PENDING",
      createdBy: user.id,
    },
  });
  await prisma.notification.create({
    data: {
      userId: user.id,
      studentId: student.id,
      title: "Replacement request submitted",
      message: `${input.data.requestType.replaceAll("_", " ")} replacement request is awaiting Registrar review.`,
      createdBy: user.id,
    },
  });
  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      createdBy: user.id,
      action: "REPLACEMENT_REQUEST_CREATED",
      targetType: "ReplacementRequest",
      targetId: replacementRequest.id,
      details: `requestType=${input.data.requestType}`,
    },
  });
  return NextResponse.json({ id: replacementRequest.id, status: replacementRequest.status }, { status: 201 });
}
