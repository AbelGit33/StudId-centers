"use client";

import { useState } from "react";
import { Download, LoaderCircle, PackageCheck, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

type StudentRow = { studentId: string; cardId: string; name: string; studentNumber: string };

export function PrintQueueActions({ rows, printed }: { rows: StudentRow[]; printed: StudentRow[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function csrfToken() {
    const response = await fetch("/api/auth/csrf", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not secure this print request.");
    return (await response.json() as { csrfToken: string }).csrfToken;
  }

  async function generate(action: "generate" | "printed") {
    if (!selected.length) {
      setNotice("Select at least one approved ID card.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const csrf = await csrfToken();
      const response = await fetch("/api/cards/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
        body: JSON.stringify({ studentIds: selected, action }),
      });
      const result = await response.json() as { error?: string; batchId?: string; studentIds?: string[] };
      if (!response.ok) throw new Error(result.error ?? "Print batch failed.");
      if (action === "generate") {
        const pdfResponse = await fetch("/api/cards/export", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
          body: JSON.stringify({ studentId: result.batchId, format: "batch", studentIds: result.studentIds }),
        });
        if (!pdfResponse.ok) throw new Error((await pdfResponse.json() as { error?: string }).error ?? "Batch PDF failed.");
        const blob = await pdfResponse.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `inu-card-batch-${result.batchId}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
        setNotice(`A four-sheet-ready batch PDF was generated for ${result.studentIds?.length ?? 0} cards.`);
      } else {
        setNotice(`Marked ${result.studentIds?.length ?? 0} cards as PRINTED.`);
        setSelected([]);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Print batch failed.");
    } finally {
      setBusy(false);
    }
  }

  async function markCollected(cardId: string) {
    setBusy(true);
    setNotice("");
    try {
      const csrf = await csrfToken();
      const response = await fetch(`/api/cards/${cardId}/collected`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
      });
      if (!response.ok) throw new Error((await response.json() as { error?: string }).error ?? "Collection update failed.");
      setNotice("Card marked as collected.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Collection update failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={() => void generate("generate")}><Download className="mr-2 h-4 w-4" />Generate batch PDF</Button>
        <Button type="button" disabled={busy} onClick={() => void generate("printed")}><Printer className="mr-2 h-4 w-4" />Mark selected PRINTED</Button>
      </div>
      {notice && <p className="text-sm text-primary" role="status">{notice}</p>}
      <section className="app-panel">
        <h2 className="text-lg font-semibold text-foreground">Approved cards ready for printing</h2>
        {rows.length ? (
          <div className="mt-4 divide-y divide-border">
            {rows.map((row) => (
              <label className="flex cursor-pointer items-center gap-3 py-4" key={row.studentId}>
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  checked={selected.includes(row.studentId)}
                  onChange={(event) => setSelected((current) => event.target.checked ? [...current, row.studentId] : current.filter((id) => id !== row.studentId))}
                />
                <span>
                  <span className="block font-semibold text-foreground">{row.name}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{row.studentNumber}</span>
                </span>
              </label>
            ))}
          </div>
        ) : <p className="mt-5 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">No approved cards are waiting for printing.</p>}
      </section>
      <section className="app-panel">
        <h2 className="text-lg font-semibold text-foreground">Printed, awaiting collection</h2>
        {printed.length ? (
          <div className="mt-4 divide-y divide-border">
            {printed.map((row) => (
              <div className="flex flex-wrap items-center justify-between gap-3 py-4" key={row.cardId}>
                <div><p className="font-semibold text-foreground">{row.name}</p><p className="mt-1 text-xs text-muted-foreground">{row.studentNumber}</p></div>
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void markCollected(row.cardId)}><PackageCheck className="mr-2 h-4 w-4" />Mark collected</Button>
              </div>
            ))}
          </div>
        ) : <p className="mt-5 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">No printed cards are awaiting collection.</p>}
      </section>
    </div>
  );
}
