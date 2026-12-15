import Image from "next/image";
import { PhotoReviewActions } from "@/components/photos/photo-review-actions";
import { requireRole } from "@/lib/auth";
import { createSignedPhotoUrl } from "@/lib/photo-storage";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Photo approval queue" };

export default async function PhotoApprovalQueuePage() {
  await requireRole(["SUPER_ADMIN", "REGISTRAR"]);
  const pending = await prisma.photo.findMany({
    where: { status: "PENDING_REVIEW", deletedAt: null, student: { photoStorageKey: { not: null }, deletedAt: null } },
    include: {
      student: {
        include: {
          college: { select: { name: true } },
          department: { select: { name: true } },
          photos: {
            where: { status: "APPROVED", deletedAt: null },
            orderBy: { version: "desc" },
            take: 1,
            select: { id: true },
          },
        },
      },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  return (
    <div className="space-y-7">
      <header>
        <p className="app-eyebrow">REGISTRAR OFFICE</p>
        <h1 className="app-page-title">Photo approval queue</h1>
        <p className="mt-2 text-sm text-muted-foreground">Review submitted student photos. Only this authenticated queue exposes expiring private photo links.</p>
      </header>
      {!pending.length ? (
        <section className="app-panel py-12 text-center">
          <h2 className="font-semibold text-foreground">No photos waiting for review</h2>
          <p className="mt-2 text-sm text-muted-foreground">New student photo submissions will appear here.</p>
        </section>
      ) : (
        <div className="space-y-5">
          {pending.map((photo) => (
            <article className="app-panel" key={photo.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="app-eyebrow">{photo.student.studentNumber} · PHOTO VERSION {photo.version}</p>
                  <h2 className="mt-1 text-lg font-semibold text-foreground">{photo.student.firstName} {photo.student.middleName} {photo.student.lastName}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{photo.student.college.name} · {photo.student.department.name}</p>
                </div>
                <time className="text-xs text-muted-foreground" dateTime={photo.createdAt.toISOString()}>{photo.createdAt.toLocaleString()}</time>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Previous approved photo</p>
                  <div className="relative mx-auto aspect-[3/4] max-h-80 overflow-hidden rounded-xl border border-border bg-muted">
                    {photo.student.photos[0] ? (
                      <Image alt={`Previously approved photo for ${photo.student.studentNumber}`} className="object-cover" fill sizes="(max-width: 640px) 90vw, 320px" src={createSignedPhotoUrl(photo.student.photos[0].id)} unoptimized />
                    ) : <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No previously approved photo</p>}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Submitted photo · pending</p>
                  <div className="relative mx-auto aspect-[3/4] max-h-80 overflow-hidden rounded-xl border border-border bg-muted">
                    <Image alt={`Pending photo version ${photo.version} for ${photo.student.studentNumber}`} className="object-cover" fill sizes="(max-width: 640px) 90vw, 320px" src={createSignedPhotoUrl(photo.id)} unoptimized />
                  </div>
                </div>
              </div>
              <div className="mt-5 border-t border-border pt-5">
                <PhotoReviewActions photoId={photo.id} />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
