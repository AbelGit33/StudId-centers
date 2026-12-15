import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CardSettingsForm } from "@/components/cards/card-settings-form";

export const metadata = { title: "Card settings" };

export default async function CardSettingsPage() {
  await requireRole(["SUPER_ADMIN", "REGISTRAR"]);
  const settings = await prisma.setting.findMany({
    where: { key: { in: ["card.validityYears", "card.defaultTemplate", "card.signatoryName", "card.signatureStorageKey", "student.idFormat", "brand.universityName", "brand.universityNameAm", "privacy.retentionDays"] }, deletedAt: null },
  });
  const values = new Map(settings.map((setting) => [setting.key, setting.value]));
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="app-eyebrow">ID CARD SYSTEM</p>
        <h1 className="app-page-title">Card settings</h1>
        <p className="mt-2 text-sm text-muted-foreground">Configure validity, the default card template, and the registrar signatory.</p>
      </div>
      <CardSettingsForm
        initial={{
          validityYears: Number(values.get("card.validityYears") ?? "4") || 4,
          defaultTemplate: (values.get("card.defaultTemplate") as "classic" | "modern" | "dark") || "classic",
          signatoryName: values.get("card.signatoryName") ?? "University Registrar",
          signatureDataUrl: values.get("card.signatureStorageKey") ?? "",
          studentIdFormat: values.get("student.idFormat") ?? "INU-{YEAR}-{SEQ:4}",
          universityName: values.get("brand.universityName") ?? "INJIBARA UNIVERSITY",
          universityNameAm: values.get("brand.universityNameAm") ?? "የኢንጅባራ ዩኒቨርሲቲ",
          dataRetentionDays: Number(values.get("privacy.retentionDays") ?? "365") || 365,
        }}
      />
    </div>
  );
}
