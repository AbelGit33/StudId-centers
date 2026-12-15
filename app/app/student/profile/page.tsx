import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StudentProfileForm } from "@/components/students/student-profile-form";

export const metadata = { title: "My profile" };

export default async function StudentProfilePage() {
  const user = await requireRole(["STUDENT"]);
  const student = await prisma.student.findFirst({ where: { userId: user.id, deletedAt: null } });
  if (!student) redirect("/403");
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div><Link className="text-sm font-semibold text-primary hover:underline" href="/app/student">← Student dashboard</Link><p className="app-eyebrow mt-5">LIMITED PROFILE</p><h1 className="app-page-title">My profile</h1></div>
      <StudentProfileForm initial={{
        phone: student.phone ?? "",
        email: student.email ?? "",
        region: student.region ?? "",
        zone: student.zone ?? "",
        woreda: student.woreda ?? "",
        emergencyName: student.emergencyName ?? "",
        emergencyPhone: student.emergencyPhone ?? "",
        emergencyRelation: student.emergencyRelation ?? "",
        bloodGroup: student.bloodGroup ?? "",
      }} />
    </div>
  );
}
