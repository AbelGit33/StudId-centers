"use client";

import Link from "next/link";
import { useState, type ChangeEvent } from "react";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, LoaderCircle, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StudentRegistrationInput } from "@/lib/student-management";

type PreviewRow = {
  rowNumber: number;
  data: StudentRegistrationInput | null;
  errors: string[];
  warnings: string[];
};

type PreviewResponse = {
  rows: PreviewRow[];
  validCount: number;
  errorCount: number;
  warningCount: number;
  error?: string;
};

export function StudentImport() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDuplicates, setConfirmDuplicates] = useState(false);
  const [result, setResult] = useState("");

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
    setPreview(null);
    setResult("");
    setError("");
    setConfirmDuplicates(false);
  }

  async function upload() {
    if (!file) {
      setError("Choose a CSV or XLSX file first.");
      return;
    }
    setBusy(true);
    setError("");
    setPreview(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/students/import/preview", { method: "POST", body });
      const data = await response.json() as PreviewResponse;
      if (!response.ok) throw new Error(data.error ?? "Could not read the file.");
      setPreview(data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not read the file.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmImport() {
    if (!preview) return;
    const validRows = preview.rows.filter((row) => row.data && row.errors.length === 0);
    if (!validRows.length) return;
    if (preview.warningCount > 0 && !confirmDuplicates) {
      setError("Review and confirm the duplicate warnings before importing.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const csrf = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrf.ok) throw new Error("Could not start a secure request.");
      const { csrfToken } = await csrf.json() as { csrfToken: string };
      const response = await fetch("/api/students/import/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify({
          rows: validRows.map((row) => row.data),
          confirmDuplicates,
        }),
      });
      const data = await response.json() as { importedCount?: number; error?: string; duplicateRows?: Array<{ row: number; studentNumbers: string[] }> };
      if (!response.ok) {
        if (data.duplicateRows?.length) {
          setConfirmDuplicates(false);
          setPreview((current) => current ? { ...current, warningCount: Math.max(current.warningCount, data.duplicateRows?.length ?? 0) } : current);
          setError(`${data.error ?? "Possible duplicates found."} Rows: ${data.duplicateRows.map((row) => `${row.row} (${row.studentNumbers.join(", ")})`).join("; ")}`);
          return;
        }
        throw new Error(data.error ?? "The import could not be completed.");
      }
      setResult(`Successfully imported ${data.importedCount ?? 0} student records. The transaction completed without partial inserts.`);
      setPreview(null);
      setFile(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The import could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="app-panel">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-3">
            <span className="app-stat-icon"><FileSpreadsheet className="h-5 w-5" aria-hidden="true" /></span>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Prepare your spreadsheet</h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
                Use the provided template and keep its column headers. Imports are limited to 500 rows and 5 MB. No records are added until you confirm the preview.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link className="app-filter-button" href="/api/students/import/template?format=csv">CSV template</Link>
            <Link className="app-filter-button" href="/api/students/import/template?format=xlsx">XLSX template</Link>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-end gap-3 border-t border-border pt-5">
          <label className="min-w-[220px] flex-1">
            <span className="form-label">Student file</span>
            <input className="form-input mt-2" accept=".csv,.xlsx" onChange={chooseFile} type="file" />
          </label>
          <Button disabled={busy || !file} onClick={() => void upload()} type="button">
            {busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="mr-2 h-4 w-4" aria-hidden="true" />}
            Upload and preview
          </Button>
        </div>
      </section>

      {error && <p className="form-error" role="alert">{error}</p>}
      {result && (
        <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-foreground" role="status">
          <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" />{result}
          <Link className="ml-auto font-semibold text-primary hover:underline" href="/app/students">View list</Link>
        </div>
      )}

      {preview && (
        <section className="app-panel space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Import preview</h2>
              <p className="mt-1 text-sm text-muted-foreground">Review row-level errors and duplicate warnings before confirming.</p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="app-meta-pill">{preview.rows.length} rows</span>
              <span className="app-meta-pill text-primary">{preview.validCount} valid</span>
              <span className="app-meta-pill text-destructive">{preview.errorCount} with errors</span>
              <span className="app-meta-pill text-amber-700">{preview.warningCount} warnings</span>
            </div>
          </div>

          <div className="max-h-[520px] overflow-auto rounded-xl border border-border">
            <table className="student-table min-w-[760px]">
              <thead><tr><th>Row</th><th>Student</th><th>Student ID</th><th>Result</th></tr></thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.rowNumber}>
                    <td>{row.rowNumber}</td>
                    <td className="font-medium text-foreground">
                      {row.data ? `${row.data.firstName} ${row.data.middleName} ${row.data.lastName}` : "Invalid row"}
                    </td>
                    <td className="text-muted-foreground">{row.data ? "Generated after import" : "Not assigned"}</td>
                    <td>
                      {row.errors.map((message) => <p className="mb-1 text-xs text-destructive" key={message}>{message}</p>)}
                      {row.warnings.map((message) => <p className="mb-1 flex items-start gap-1 text-xs text-amber-700 dark:text-amber-300" key={message}><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />{message}</p>)}
                      {!row.errors.length && !row.warnings.length && <span className="text-xs font-semibold text-primary">Ready</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {preview.warningCount > 0 && (
            <label className="flex items-start gap-3 text-sm text-foreground">
              <input checked={confirmDuplicates} className="mt-1" onChange={(event) => setConfirmDuplicates(event.target.checked)} type="checkbox" />
              I reviewed the possible duplicates and confirm the valid rows are new student records.
            </label>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {preview.errorCount ? "Rows with errors will be skipped. Valid rows are committed together." : "All rows are valid and will be committed together."}
            </p>
            <Button disabled={busy || preview.validCount === 0 || (preview.warningCount > 0 && !confirmDuplicates)} onClick={() => void confirmImport()} type="button">
              {busy && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Import {preview.validCount} valid rows
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
