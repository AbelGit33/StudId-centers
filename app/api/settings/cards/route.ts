import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";

const settingsSchema = z.object({
  validityYears: z.coerce.number().int().min(1).max(20),
  defaultTemplate: z.enum(["classic", "modern", "dark"]),
  signatoryName: z.string().trim().min(2).max(160),
  signatureDataUrl: z.string().max(350_000).optional(),
  studentIdFormat: z.string().trim().min(5).max(120).optional(),
  universityName: z.string().trim().min(2).max(160).optional(),
  universityNameAm: z.string().trim().min(2).max(160).optional(),
  dataRetentionDays: z.coerce.number().int().min(30).max(3650).optional(),
});

export async function POST(request: NextRequest) {
  if (!(await verifyCsrf(request))) return NextResponse.json({ error: "Your session expired. Refresh and retry." }, { status: 403 });
  const user = await requireRole(["SUPER_ADMIN", "REGISTRAR"]);
  const input = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Please correct the card settings.", issues: input.error.issues }, { status: 400 });
  if (input.data.signatureDataUrl) {
    if (!/^data:image\/(png|jpeg|webp);base64,/i.test(input.data.signatureDataUrl)) {
      return NextResponse.json({ error: "Signature must be a PNG, JPEG, or WebP image." }, { status: 415 });
    }
  }

  await prisma.$transaction(async (transaction) => {
    const values: Array<[string, string]> = [
      ["card.validityYears", String(input.data.validityYears)],
      ["card.defaultTemplate", input.data.defaultTemplate],
      ["card.signatoryName", input.data.signatoryName],
    ];
    if (input.data.studentIdFormat) values.push(["student.idFormat", input.data.studentIdFormat]);
    if (input.data.universityName) values.push(["brand.universityName", input.data.universityName]);
    if (input.data.universityNameAm) values.push(["brand.universityNameAm", input.data.universityNameAm]);
    if (input.data.dataRetentionDays) values.push(["privacy.retentionDays", String(input.data.dataRetentionDays)]);
    if (input.data.signatureDataUrl) values.push(["card.signatureStorageKey", input.data.signatureDataUrl]);
    for (const [key, value] of values) {
      await transaction.setting.upsert({
        where: { key },
        update: { value, deletedAt: null, createdBy: user.id },
        create: { key, value, createdBy: user.id },
      });
    }
    await transaction.auditLog.create({
      data: {
        actorId: user.id,
        createdBy: user.id,
        action: "CARD_SETTINGS_UPDATED",
        targetType: "Setting",
        details: `validityYears=${input.data.validityYears}; defaultTemplate=${input.data.defaultTemplate}; signatory=${input.data.signatoryName}`,
      },
    });
  });
  return NextResponse.json({ ok: true });
}
