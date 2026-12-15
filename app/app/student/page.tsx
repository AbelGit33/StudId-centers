import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { requireRole, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { STUDENT_STATUS_LABELS, type StudentStatus } from "@/lib/roles";
import { PhotoStudio } from "@/components/photos/photo-studio";
import { createSignedPhotoUrl } from "@/lib/photo-storage";
import { ReplacementRequestForm } from "@/components/students/replacement-request-form";

export const metadata = { title: "My student ID" };

export default async function StudentPortalPage() {
  const user = await requireRole(["STUDENT"]);
  const student = await prisma.student.findFirst({
    where: { userId: user.id, deletedAt: null },
    include: {
      college: true,
      department: true,
      program: true,
      idCards: { where: { status: "ACTIVE", deletedAt: null }, take: 1 },
      photos: { where: { deletedAt: null }, orderBy: { version: "desc" }, take: 20 },
      notifications: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 10 },
      replacements: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!student) redirect("/403");

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <div>
        <p className="app-eyebrow">STUDENT PORTAL</p>
        <h1 className="app-page-title">Welcome, {student.firstName}.</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your university identity and academic profile at a glance.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link className="app-filter-button" href="/app/student/wallet">Open digital wallet</Link>
          <Link className="app-filter-button" href="/app/student/profile">Edit profile</Link>
          <Link className="app-filter-button" href="/change-password">Change password</Link>
        </div>
      </div>
      <section className="app-student-card">
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-200">INJIBARA UNIVERSITY · STUDENT ID</p>
            <p className="mt-8 text-2xl font-semibold text-white">{student.firstName} {student.middleName} {student.lastName}</p>
            <p className="mt-2 text-sm text-white/65">{student.firstNameAm} {student.middleNameAm} {student.lastNameAm}</p>
            <p className="mt-7 font-mono text-lg font-semibold tracking-[0.08em] text-white">{student.studentNumber}</p>
          </div>
          <span className="status-pill status-active">{student.idCards[0]?.cardNumber ?? "ID card pending"}</span>
        </div>
      </section>
      <section className="app-panel">
        <h2 className="text-lg font-semibold text-foreground">My ID timeline</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-4">
          {[
            ["Registered", ["REGISTERED", "PENDING_PHOTO", "PHOTO_PENDING", "READY_FOR_PRINT", "PRINTED", "ACTIVE"].includes(student.status)],
            ["Photo approved", ["READY_FOR_PRINT", "PRINTED", "ACTIVE"].includes(student.status)],
            ["Printed", ["PRINTED", "ACTIVE"].includes(student.status)],
            ["Active", student.status === "ACTIVE"],
          ].map(([label, complete], index) => (
            <li key={String(label)} className="relative rounded-xl border border-border p-4">
              <span className={`mb-3 grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${complete ? "bg-primary text-white" : "bg-muted text-muted-foreground"}`}>{index + 1}</span>
              <p className="text-sm font-semibold text-foreground">{label}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="app-panel">
        <h2 className="text-lg font-semibold text-foreground">Notifications</h2>
        {student.notifications.length ? (
          <div className="mt-4 divide-y divide-border">
            {student.notifications.map((notification) => (
              <article className="py-3" key={notification.id}>
                <div className="flex flex-wrap items-start justify-between gap-2"><p className="text-sm font-semibold text-foreground">{notification.title}</p><time className="text-xs text-muted-foreground" dateTime={notification.createdAt.toISOString()}>{notification.createdAt.toLocaleString()}</time></div>
                <p className="mt-1 text-sm text-muted-foreground">{notification.message}</p>
              </article>
            ))}
          </div>
        ) : <p className="mt-4 text-sm text-muted-foreground">No notifications yet.</p>}
      </section>
      <section className="app-panel">
        <h2 className="text-lg font-semibold text-foreground">Replacement request</h2>
        <p className="mt-1 text-sm text-muted-foreground">Request lost, damaged or name-change reissuance.</p>
        <div className="mt-5"><ReplacementRequestForm /></div>
        {student.replacements.length > 0 && (
          <div className="mt-6 border-t border-border pt-5">
            <h3 className="text-sm font-semibold text-foreground">Recent requests</h3>
            <div className="mt-3 space-y-2">
              {student.replacements.map((request) => (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3" key={request.id}><div><p className="text-sm font-semibold text-foreground">{request.requestType.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-muted-foreground">{request.reason}</p></div><span className="status-pill">{request.status}</span></div>
              ))}
            </div>
          </div>
        )}
      </section>
      <section className="app-panel">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Academic profile</h2>
            <p className="mt-1 text-sm text-muted-foreground">Your current study details.</p>
          </div>
          <span className={`status-pill status-${student.status.toLowerCase()}`}>
            {STUDENT_STATUS_LABELS[student.status as StudentStatus] ?? student.status}
          </span>
        </div>
        <dl className="mt-5 grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
          <div><dt className="text-xs font-medium text-muted-foreground">College</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.college.name}</dd></div>
          <div><dt className="text-xs font-medium text-muted-foreground">Department</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.department.name}</dd></div>
          <div><dt className="text-xs font-medium text-muted-foreground">Programme</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.program.name} · {student.program.durationYears} years</dd></div>
          <div><dt className="text-xs font-medium text-muted-foreground">Enrollment year</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.enrollmentYear}</dd></div>
        </dl>
      </section>
      <PhotoStudio studentId={student.id} />
      <section className="app-panel">
        <h2 className="text-lg font-semibold text-foreground">Photo version history</h2>
        <p className="mt-1 text-sm text-muted-foreground">Each image is available through a short-lived private link.</p>
        {student.photos.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {student.photos.map((photo) => (
              <article className="rounded-xl border border-border p-3" key={photo.id}>
                <div className="relative mx-auto aspect-[3/4] max-h-64 overflow-hidden rounded-lg bg-muted">
                  <Image alt={`Your photo version ${photo.version}`} className="object-cover" fill sizes="(max-width: 640px) 90vw, 240px" src={createSignedPhotoUrl(photo.id)} unoptimized />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">Version {photo.version}</p>
                  <span className={`status-pill status-${photo.status.toLowerCase()}`}>{photo.status.replaceAll("_", " ")}</span>
                </div>
                {photo.reviewReason && <p className="mt-2 text-xs text-muted-foreground">Registrar note: {photo.reviewReason}</p>}
                <time className="mt-2 block text-xs text-muted-foreground" dateTime={photo.createdAt.toISOString()}>{photo.createdAt.toLocaleString()}</time>
              </article>
            ))}
          </div>
        ) : <p className="mt-4 text-sm text-muted-foreground">No photos have been submitted yet.</p>}
      </section>
    </div>
  );
}
