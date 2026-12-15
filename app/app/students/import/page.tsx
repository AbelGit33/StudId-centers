import Link from "next/link";
import { StudentImport } from "@/components/students/student-import";
import { requireCollegeScope } from "@/lib/auth";

export const metadata = { title: "Import students" };

export default async function StudentImportPage() {
  await requireCollegeScope();
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Link className="text-sm font-semibold text-primary hover:underline" href="/app/students">← Back to student records</Link>
      <div>
        <p className="app-eyebrow">STUDENT RECORDS</p>
        <h1 className="app-page-title">Bulk import</h1>
        <p className="mt-2 text-sm text-muted-foreground">Upload CSV or XLSX, review every row, then confirm the valid records together.</p>
      </div>
      <StudentImport />
    </div>
  );
}
