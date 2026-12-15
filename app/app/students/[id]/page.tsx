import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CalendarDays, GraduationCap, MapPin, Phone, UserRound } from "lucide-react";
import { StudentStatusControl } from "@/components/students/student-row-actions";
import { requireCollegeScope } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { STUDENT_STATUS_LABELS, type StudentStatus } from "@/lib/roles";
import { getStudentStatusTransitions } from "@/lib/student-management";
import { createSignedPhotoUrl } from "@/lib/photo-storage";

export const metadata = { title: "Student profile" };

type Props = { params: Promise<{ id: string }> };

export default async function StudentDetailPage({ params }: Props) {
  const { id } = await params;
  const student = await prisma.student.findFirst({
    where: { id, deletedAt: null },
    include: {
      college: true,
      department: true,
      program: true,
      photos: { where: { deletedAt: null }, orderBy: { version: "desc" }, take: 30 },
    },
  });
  if (!student) notFound();
  await requireCollegeScope(student.collegeId);

  const history = await prisma.auditLog.findMany({
    where: { targetType: "Student", targetId: student.id, deletedAt: null },
    include: { actor: { select: { firstName: true, lastName: true } } },
    orderBy: { createdAt: "asc" },
    take: 100,
  });
  const allowedTransitions = getStudentStatusTransitions(student.status);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link className="text-sm font-semibold text-primary hover:underline" href="/app/students">← Student records</Link>
          <p className="app-eyebrow mt-5">STUDENT PROFILE · {student.studentNumber}</p>
          <h1 className="app-page-title">{student.firstName} {student.middleName} {student.lastName}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{student.firstNameAm} {student.middleNameAm} {student.lastNameAm}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`status-pill status-${student.status.toLowerCase()}`}>{STUDENT_STATUS_LABELS[student.status as StudentStatus] ?? student.status}</span>
          <Link className="app-filter-button" href={`/app/students/${student.id}/edit`}>Edit record</Link>
          <Link className="app-filter-button" href={`/cards/${student.id}`}>Design ID card</Link>
        </div>
      </div>

      <StudentStatusControl id={student.id} status={student.status} transitions={allowedTransitions} />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_0.8fr]">
        <section className="app-panel">
          <h2 className="text-lg font-semibold text-foreground">Personal information</h2>
          <dl className="mt-5 grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
            <div><dt className="text-xs text-muted-foreground">Sex</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.gender}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Date of birth</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.dateOfBirth?.toLocaleDateString() ?? "Not provided"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Nationality</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.nationality}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Email</dt><dd className="mt-1 break-all text-sm font-semibold text-foreground">{student.email ?? "Not provided"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Phone</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.phone ?? "Not provided"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Address</dt><dd className="mt-1 text-sm font-semibold text-foreground">{[student.region, student.zone, student.woreda].filter(Boolean).join(" / ") || "Not provided"}</dd></div>
          </dl>
        </section>

        <section className="app-panel">
          <h2 className="text-lg font-semibold text-foreground">Academic record</h2>
          <dl className="mt-5 space-y-4 border-t border-border pt-5">
            <div className="flex gap-3"><GraduationCap className="h-4 w-4 text-primary" aria-hidden="true" /><div><dt className="text-xs text-muted-foreground">College</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.college.name}</dd></div></div>
            <div className="flex gap-3"><UserRound className="h-4 w-4 text-primary" aria-hidden="true" /><div><dt className="text-xs text-muted-foreground">Department / programme</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.department.name}{student.program.name !== student.department.name ? ` · ${student.program.name}` : ""} · {student.program.durationYears}-year programme</dd></div></div>
            <div className="flex gap-3"><CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" /><div><dt className="text-xs text-muted-foreground">Level and study year</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.programLevel} · Year {student.studyYear}, semester {student.semester}</dd></div></div>
            <div className="flex gap-3"><MapPin className="h-4 w-4 text-primary" aria-hidden="true" /><div><dt className="text-xs text-muted-foreground">Admission</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.admissionYear} · {student.entryType}</dd></div></div>
            <div className="flex gap-3"><Phone className="h-4 w-4 text-primary" aria-hidden="true" /><div><dt className="text-xs text-muted-foreground">Emergency contact</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.emergencyName ?? "Not provided"}{student.emergencyPhone ? ` · ${student.emergencyPhone}` : ""}{student.emergencyRelation ? ` · ${student.emergencyRelation}` : ""}</dd></div></div>
            <div><dt className="text-xs text-muted-foreground">Blood group</dt><dd className="mt-1 text-sm font-semibold text-foreground">{student.bloodGroup ?? "Not provided"}</dd></div>
          </dl>
        </section>
      </div>

      <section className="app-panel">
        <h2 className="text-lg font-semibold text-foreground">Photo versions</h2>
        <p className="mt-1 text-sm text-muted-foreground">Private, time-limited previews and review decisions for this student.</p>
        {student.photos.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {student.photos.map((photo) => (
              <article className="rounded-xl border border-border p-3" key={photo.id}>
                <div className="relative mx-auto aspect-[3/4] max-h-64 overflow-hidden rounded-lg bg-muted">
                  <Image alt={`Photo version ${photo.version} for ${student.studentNumber}`} className="object-cover" fill sizes="(max-width: 640px) 90vw, 220px" src={createSignedPhotoUrl(photo.id)} unoptimized />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">Version {photo.version}</p>
                  <span className="status-pill">{photo.status.replaceAll("_", " ")}</span>
                </div>
                {photo.reviewReason && <p className="mt-2 text-xs text-muted-foreground">Review note: {photo.reviewReason}</p>}
                <time className="mt-2 block text-xs text-muted-foreground" dateTime={photo.createdAt.toISOString()}>{photo.createdAt.toLocaleString()}</time>
              </article>
            ))}
          </div>
        ) : <p className="mt-4 text-sm text-muted-foreground">No photos have been submitted.</p>}
      </section>

      <section className="app-panel">
        <h2 className="text-lg font-semibold text-foreground">Status timeline & audit history</h2>
        <p className="mt-1 text-sm text-muted-foreground">Record creation, edits, and server-validated status changes.</p>
        {history.length ? (
          <ol className="mt-5 space-y-4 border-l border-border pl-5">
            {history.map((event) => (
              <li className="relative" key={event.id}>
                <span className="absolute -left-[1.6rem] top-1 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-background" />
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{event.action.replaceAll("_", " ")}</p>
                    {event.details && <p className="mt-1 text-sm text-muted-foreground">{event.details}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">By {event.actor ? `${event.actor.firstName} ${event.actor.lastName}` : "System"}</p>
                  </div>
                  <time className="text-xs text-muted-foreground" dateTime={event.createdAt.toISOString()}>{event.createdAt.toLocaleString()}</time>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-5 text-sm text-muted-foreground">No audit events have been recorded for this student.</p>
        )}
      </section>
    </div>
  );
}
