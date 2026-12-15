import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readPrivatePhoto, verifySignedPhotoUrl } from "@/lib/photo-storage";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!verifySignedPhotoUrl(id, request.nextUrl.searchParams.get("expires"), request.nextUrl.searchParams.get("signature"))) {
    return new NextResponse("A valid, unexpired photo signature is required.", {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    });
  }
  const photo = await prisma.photo.findFirst({
    where: { id, deletedAt: null },
    select: { storageKey: true },
  });
  if (!photo) return new NextResponse("Photo not found.", { status: 404, headers: { "Cache-Control": "no-store" } });

  try {
    const bytes = await readPrivatePhoto(photo.storageKey);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(bytes.length),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Could not read private photo", error);
    return new NextResponse("Photo storage is unavailable.", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
