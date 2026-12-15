import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionRecord } from "@/lib/session";
import { createSignedPhotoUrl } from "@/lib/photo-storage";
import { verifyTokenSignature, type VerificationStatus } from "@/lib/verification";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }> };

export default async function PublicVerificationPage({ params }: Props) {
  const { token: encodedToken } = await params;
  const token = decodeURIComponent(encodedToken);
  const parsed = verifyTokenSignature(token);
  let status: VerificationStatus = "TAMPERED";
  let card = null;
  if (parsed) {
    card = await prisma.idCard.findFirst({
      where: { verificationRandomId: parsed.randomId, verificationTokenHash: parsed.tokenHash, deletedAt: null },
      include: {
        student: {
          include: {
            college: true,
            department: true,
            program: true,
            photos: { where: { status: "APPROVED", deletedAt: null }, orderBy: { version: "desc" }, take: 1 },
          },
        },
      },
    });
    if (!card) status = "NOT_FOUND";
    else if (card.status === "REVOKED") status = "REVOKED";
    else if (card.status === "LOST") status = "LOST";
    else if (card.student.status === "SUSPENDED") status = "SUSPENDED";
    else if (card.expiresAt && card.expiresAt.getTime() <= new Date().getTime()) status = "EXPIRED";
    else if (!["ACTIVE", "PRINTED"].includes(card.status)) status = "NOT_FOUND";
    else status = "VALID";
  }

  const session = await getSessionRecord();
  const privileged = Boolean(session?.user.role.key && ["SUPER_ADMIN", "REGISTRAR", "VERIFIER"].includes(session.user.role.key));
  const palette: Record<VerificationStatus, { label: string; color: string; detail: string }> = {
    VALID: { label: "VALID", color: "emerald", detail: "This Injibara University ID is active and verifiable." },
    EXPIRED: { label: "EXPIRED", color: "amber", detail: "The validity period for this ID has ended." },
    REVOKED: { label: "REVOKED", color: "red", detail: "This ID has been revoked by the university." },
    SUSPENDED: { label: "SUSPENDED", color: "red", detail: "This student's ID is currently suspended." },
    LOST: { label: "LOST", color: "red", detail: "This ID was reported lost." },
    NOT_FOUND: { label: "NOT FOUND", color: "red", detail: "No active university record matches this verification link." },
    TAMPERED: { label: "TAMPERED", color: "red", detail: "This verification link is invalid or has been altered." },
  };
  const view = palette[status];

  return (
    <main className="verification-page" style={{ "--verification-accent": view.color === "emerald" ? "#16845a" : view.color === "amber" ? "#c28a1a" : "#c83e46" } as React.CSSProperties}>
      <div className="verification-orbit" />
      <section className="verification-card" aria-live="polite">
        <div className="verification-brand">
          <Image src="/inu-light-logo.png" alt="Injibara University" width={210} height={54} priority />
        </div>
        <div className={`verification-status verification-${view.color}`}>
          <span className="verification-pulse" aria-hidden="true" />
          <p>{view.label}</p>
        </div>
        <h1>{view.detail}</h1>
        {card && status !== "NOT_FOUND" && (
          <div className="verification-profile">
            {card.student.photos[0] ? (
              <div className="verification-photo">
                <Image src={createSignedPhotoUrl(card.student.photos[0].id)} alt="" fill sizes="112px" unoptimized />
                <span className="verification-watermark">INU VERIFIED</span>
              </div>
            ) : <div className="verification-avatar">{card.student.firstName.slice(0, 1)}{card.student.lastName.slice(0, 1)}</div>}
            <div className="verification-profile-data">
              <p className="verification-name">{card.student.firstName} {card.student.middleName} {card.student.lastName}</p>
              <p className="verification-number">{card.student.studentNumber}</p>
              <dl>
                <div><dt>College</dt><dd>{card.student.college.name}</dd></div>
                <div><dt>Department</dt><dd>{card.student.department.name}</dd></div>
                <div><dt>Status</dt><dd>{status}</dd></div>
                <div><dt>Expiry</dt><dd>{card.expiresAt?.toISOString().slice(0, 10) ?? "Not set"}</dd></div>
              </dl>
              {privileged && (
                <dl className="verification-extra">
                  <div><dt>Program</dt><dd>{card.student.program.name}</dd></div>
                  <div><dt>Study year</dt><dd>{card.student.studyYear}</dd></div>
                  <div><dt>Card number</dt><dd>{card.cardNumber}</dd></div>
                  <div><dt>Issued</dt><dd>{card.issuedAt?.toISOString().slice(0, 10) ?? "Not issued"}</dd></div>
                  <div><dt>Phone</dt><dd>{card.student.phone ?? "Not provided"}</dd></div>
                  <div><dt>Email</dt><dd>{card.student.email ?? "Not provided"}</dd></div>
                </dl>
              )}
            </div>
          </div>
        )}
        <p className="verification-footer">Secure identity verification · Injibara University</p>
      </section>
    </main>
  );
}
