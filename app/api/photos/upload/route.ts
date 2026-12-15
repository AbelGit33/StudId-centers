import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { getCurrentUser } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { assertCollegeScope, assertRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { assertPhotoSigningConfigured, createPhotoStorageKey, deletePrivatePhoto, storePrivatePhoto, createSignedPhotoUrl } from "@/lib/photo-storage";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_MULTIPART_BYTES = MAX_UPLOAD_BYTES + 64 * 1024;
const allowedTypes = new Map([
  ["image/jpeg", { extension: "jpg", magic: (bytes: Buffer) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff }],
  ["image/png", { extension: "png", magic: (bytes: Buffer) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) }],
  ["image/webp", { extension: "webp", magic: (bytes: Buffer) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" }],
]);

export async function POST(request: NextRequest) {
  if (!(await verifyCsrf(request))) {
    return NextResponse.json({ error: "Your session expired. Refresh the page and try again." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to submit a student photo." }, { status: 401 });

  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_MULTIPART_BYTES) {
    return NextResponse.json({ error: "Photo upload request exceeds the 5 MB limit." }, { status: 413 });
  }
  const bodyReader = request.body?.getReader();
  if (!bodyReader) return NextResponse.json({ error: "Photo upload content is missing." }, { status: 400 });
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await bodyReader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_MULTIPART_BYTES) {
      await bodyReader.cancel();
      return NextResponse.json({ error: "Photo upload request exceeds the 5 MB limit." }, { status: 413 });
    }
    chunks.push(value);
  }
  const boundedRequest = new Request(request.url, {
    method: "POST",
    headers: request.headers,
    body: Buffer.concat(chunks),
  });
  const form = await boundedRequest.formData().catch(() => null);
  const studentId = form?.get("studentId");
  const file = form?.get("photo");
  if (typeof studentId !== "string" || !(file instanceof File)) {
    return NextResponse.json({ error: "A student ID and photo file are required." }, { status: 400 });
  }
  if (file.size < 1 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Photo must be between 1 byte and 5 MB." }, { status: 413 });
  }

  const type = allowedTypes.get(file.type);
  if (!type) return NextResponse.json({ error: "Upload a JPG, PNG, or WebP image." }, { status: 415 });
  const input = Buffer.from(await file.arrayBuffer());
  if (!type.magic(input)) return NextResponse.json({ error: "The image contents do not match the selected file type." }, { status: 415 });
  try {
    assertPhotoSigningConfigured();
  } catch (error) {
    console.error("Photo signing is not configured", error);
    return NextResponse.json({ error: "Private photo signing is not configured." }, { status: 503 });
  }

  const student = await prisma.student.findFirst({
    where: { id: studentId, deletedAt: null },
    select: { id: true, studentNumber: true, collegeId: true, userId: true, status: true },
  });
  if (!student) return NextResponse.json({ error: "Student record not found." }, { status: 404 });

  const isStudent = user.role.key === "STUDENT";
  if (isStudent) {
    if (student.userId !== user.id) return NextResponse.json({ error: "You can only submit a photo for your own profile." }, { status: 403 });
  } else {
    try {
      assertRole(user, ["SUPER_ADMIN", "REGISTRAR", "COLLEGE_OFFICER"]);
      const collegeId = assertCollegeScope(user, student.collegeId);
      if (collegeId && student.collegeId !== collegeId) {
        return NextResponse.json({ error: "You can only access students in your assigned college." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "You are not allowed to submit photos." }, { status: 403 });
    }
  }
  if (["DRAFT", "SUSPENDED", "GRADUATED"].includes(student.status)) {
    return NextResponse.json({ error: "Photos cannot be submitted for a student in this status." }, { status: 409 });
  }

  let encoded: Buffer;
  try {
    encoded = await sharp(input, { limitInputPixels: 40_000_000, failOn: "error" })
      .rotate()
      .resize(600, 800, { fit: "cover", position: "attention" })
      .webp({ quality: 88, effort: 5 })
      .toBuffer();
  } catch {
    return NextResponse.json({ error: "The image could not be decoded. Please choose a valid photo." }, { status: 400 });
  }
  const storageKey = createPhotoStorageKey(student.id);
  let stored = false;
  try {
    await storePrivatePhoto(storageKey, encoded);
    stored = true;
    const photo = await prisma.$transaction(async (transaction) => {
      await transaction.photo.updateMany({
        where: { studentId: student.id, status: "PENDING_REVIEW", deletedAt: null },
        data: { status: "SUPERSEDED" },
      });
      const version = (await transaction.photo.aggregate({
        where: { studentId: student.id },
        _max: { version: true },
      }))._max.version ?? 0;
      const created = await transaction.photo.create({
        data: {
          studentId: student.id,
          uploadedById: user.id,
          createdBy: user.id,
          storageKey,
          originalName: file.name.slice(0, 255) || `photo.${type.extension}`,
          mimeType: "image/webp",
          sizeBytes: encoded.length,
          version: version + 1,
          status: "PENDING_REVIEW",
        },
      });
      await transaction.student.update({
        where: { id: student.id },
        data: { photoStorageKey: storageKey, status: "PENDING_PHOTO" },
      });
      await transaction.auditLog.create({
        data: {
          actorId: user.id,
          createdBy: user.id,
          action: "STUDENT_PHOTO_SUBMITTED",
          targetType: "Student",
          targetId: student.id,
          details: `${student.studentNumber}; photoVersion=${created.version}`,
        },
      });
      return created;
    });
    return NextResponse.json({
      id: photo.id,
      version: photo.version,
      status: photo.status,
      previewUrl: createSignedPhotoUrl(photo.id),
    }, { status: 201 });
  } catch (error) {
    if (stored) {
      try {
        await deletePrivatePhoto(storageKey);
      } catch (cleanupError) {
        console.error("Could not remove photo after failed database write", cleanupError);
      }
    }
    console.error("Photo upload failed", { requestId: randomUUID(), error });
    return NextResponse.json({ error: "The photo could not be saved. Please try again." }, { status: 500 });
  }
}
