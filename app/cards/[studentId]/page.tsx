import Link from "next/link";
import { notFound } from "next/navigation";
import { CardPreviewWorkspace } from "@/components/cards/card-preview-workspace";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSignedPhotoUrl } from "@/lib/photo-storage";
import { cardExpiryDate, type CardSettings, type CardTemplate } from "@/lib/card-design";
import { issueVerificationToken, verificationUrl } from "@/lib/verification";

type Props = { params: Promise<{ studentId: string }> };

export default async function CardPreviewPage({ params }: Props) {
  await requireRole(["SUPER_ADMIN", "REGISTRAR", "PRINT_OFFICER"]);
  const { studentId } = await params;
  const student = await prisma.student.findFirst({
    where: {
      deletedAt: null,
      OR: [{ id: studentId }, { studentNumber: studentId }],
    },
    include: {
      college: true,
      department: true,
      program: true,
      idCards: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 1 },
      photos: { where: { status: "APPROVED", deletedAt: null }, orderBy: { version: "desc" }, take: 1 },
    },
  });
  if (!student) notFound();

  const settingRows = await prisma.setting.findMany({
    where: { key: { in: ["card.validityYears", "card.defaultTemplate", "card.signatoryName", "card.signatureStorageKey", "brand.universityName", "brand.universityNameAm"] }, deletedAt: null },
  });
  const settingsMap = new Map(settingRows.map((setting) => [setting.key, setting.value]));
  const validityYears = Math.max(1, Number(settingsMap.get("card.validityYears") ?? "4") || 4);
  const templateValue = settingsMap.get("card.defaultTemplate") ?? "classic";
  const defaultTemplate: CardTemplate = ["classic", "modern", "dark"].includes(templateValue) ? templateValue as CardTemplate : "classic";
  const settings: CardSettings = {
    validityYears,
    defaultTemplate,
    signatoryName: settingsMap.get("card.signatoryName") ?? "University Registrar",
    signatureStorageKey: settingsMap.get("card.signatureStorageKey") || undefined,
    universityName: settingsMap.get("brand.universityName") || "INJIBARA UNIVERSITY",
    universityNameAm: settingsMap.get("brand.universityNameAm") || "የኢንጅባራ ዩኒቨርሲቲ",
  };
  let card = student.idCards[0];
  if (!card) {
    card = await prisma.idCard.create({
      data: { cardNumber: `ID-${student.studentNumber}`, studentId: student.id, status: "PENDING" },
    });
  }
  let verificationToken: string | null = null;
  if (!card.verificationTokenHash || !card.verificationRandomId) {
    const issued = await issueVerificationToken(card.id, false);
    card = issued.card;
    verificationToken = issued.token;
  } else {
    verificationToken = `${card.verificationRandomId}.${card.verificationTokenHash}`;
  }
  const issueDate = card?.issuedAt?.toISOString().slice(0, 10) ?? new Date().toISOString().slice(0, 10);
  const expiryDate = card?.expiresAt?.toISOString().slice(0, 10) ?? cardExpiryDate(new Date(issueDate), validityYears);

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link className="text-sm font-semibold text-primary hover:underline" href={`/app/students/${student.id}`}>← Student profile</Link>
          <p className="app-eyebrow mt-5">ID CARD DESIGN STUDIO</p>
          <h1 className="app-page-title">{student.firstName} {student.middleName} {student.lastName}</h1>
        </div>
        <span className={`status-pill status-${student.status.toLowerCase()}`}>{student.status.replaceAll("_", " ")}</span>
      </div>
      <CardPreviewWorkspace
        cardId={card.id}
        cardStatus={card.status}
        student={{
          id: student.id,
          studentNumber: student.studentNumber,
          firstName: student.firstName,
          middleName: student.middleName,
          lastName: student.lastName,
          firstNameAm: student.firstNameAm,
          middleNameAm: student.middleNameAm,
          lastNameAm: student.lastNameAm,
          college: student.college.name,
          department: student.department.name,
          program: student.program.name,
          studyYear: student.studyYear,
          photoUrl: student.photos[0] ? createSignedPhotoUrl(student.photos[0].id) : undefined,
          issueDate,
          expiryDate,
          verificationUrl: verificationUrl(verificationToken),
        }}
        settings={settings}
      />
    </div>
  );
}
