import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSignedPhotoUrl } from "@/lib/photo-storage";
import { cardExpiryDate, type CardSettings } from "@/lib/card-design";
import { issueVerificationToken, verificationUrl } from "@/lib/verification";
import { WalletWorkspace } from "@/components/students/wallet-workspace";

export const metadata = { title: "My digital wallet" };

export default async function StudentWalletPage() {
  const user = await requireRole(["STUDENT"]);
  const student = await prisma.student.findFirst({
    where: { userId: user.id, deletedAt: null },
    include: {
      college: true,
      department: true,
      program: true,
      idCards: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 1 },
      photos: { where: { status: "APPROVED", deletedAt: null }, orderBy: { version: "desc" }, take: 1 },
    },
  });
  if (!student) redirect("/403");
  let card = student.idCards[0];
  if (!card) card = await prisma.idCard.create({ data: { cardNumber: `ID-${student.studentNumber}`, studentId: student.id, status: "PENDING" } });
  let token: string;
  if (!card.verificationRandomId || !card.verificationTokenHash) {
    const issued = await issueVerificationToken(card.id, false);
    card = issued.card;
    token = issued.token;
  } else {
    token = `${card.verificationRandomId}.${card.verificationTokenHash}`;
  }
  const settingRows = await prisma.setting.findMany({ where: { key: { in: ["card.validityYears", "card.defaultTemplate", "card.signatoryName", "card.signatureStorageKey", "brand.universityName", "brand.universityNameAm"] }, deletedAt: null } });
  const settingMap = new Map(settingRows.map((setting) => [setting.key, setting.value]));
  const validityYears = Math.max(1, Number(settingMap.get("card.validityYears") ?? "4") || 4);
  const issueDate = card.issuedAt?.toISOString().slice(0, 10) ?? new Date().toISOString().slice(0, 10);
  const expiryDate = card.expiresAt?.toISOString().slice(0, 10) ?? cardExpiryDate(new Date(issueDate), validityYears);
  const settings: CardSettings = {
    validityYears,
    defaultTemplate: (settingMap.get("card.defaultTemplate") as "classic" | "modern" | "dark") ?? "classic",
    signatoryName: settingMap.get("card.signatoryName") ?? "University Registrar",
    signatureStorageKey: settingMap.get("card.signatureStorageKey") || undefined,
    universityName: settingMap.get("brand.universityName") || "INJIBARA UNIVERSITY",
    universityNameAm: settingMap.get("brand.universityNameAm") || "የኢንጅባራ ዩኒቨርሲቲ",
  };
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div><Link className="text-sm font-semibold text-primary hover:underline" href="/app/student">← Student dashboard</Link><p className="app-eyebrow mt-5">MOBILE WALLET</p><h1 className="app-page-title">My digital ID</h1></div>
      <WalletWorkspace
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
          verificationUrl: verificationUrl(token),
        }}
        settings={settings}
      />
    </div>
  );
}
