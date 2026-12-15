"use client";

import { useRef, useState } from "react";
import { Download, LoaderCircle, RotateCw } from "lucide-react";
import { toPng } from "html-to-image";
import { CardCanvas } from "@/components/cards/card-canvas";
import { Card3DPreview } from "@/components/cards/card-3d-preview";
import { CARD_TEMPLATES, type CardOrientation, type CardSettings, type CardStudent, type CardTemplate } from "@/lib/card-design";
import { Button } from "@/components/ui/button";
import { CardLifecycleActions } from "@/components/cards/card-lifecycle-actions";

export function CardPreviewWorkspace({
  student,
  settings,
  cardId,
  cardStatus,
}: {
  student: CardStudent;
  settings: CardSettings;
  cardId: string;
  cardStatus: string;
}) {
  const [template, setTemplate] = useState<CardTemplate>(settings.defaultTemplate);
  const [orientation, setOrientation] = useState<CardOrientation>("landscape");
  const [side, setSide] = useState<"front" | "back">("front");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);

  async function downloadPng(selectedSide: "front" | "back") {
    const element = selectedSide === "front" ? frontRef.current : backRef.current;
    if (!element) return;
    setBusy(true);
    setNotice("");
    try {
      const url = await toPng(element, { pixelRatio: 2, cacheBust: true, width: orientation === "landscape" ? 856 : 540, height: orientation === "landscape" ? 540 : 856 });
      const link = document.createElement("a");
      link.href = url;
      link.download = `${student.studentNumber}-${selectedSide}-${template}.png`;
      link.click();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "PNG export failed.");
    } finally {
      setBusy(false);
    }
  }

  async function exportPdf() {
    setBusy(true);
    setNotice("");
    try {
      if (!frontRef.current || !backRef.current) throw new Error("Card previews are not ready.");
      const [front, back] = await Promise.all([
        toPng(frontRef.current, { pixelRatio: 2, cacheBust: true }),
        toPng(backRef.current, { pixelRatio: 2, cacheBust: true }),
      ]);
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Could not secure the export.");
      const { csrfToken } = await csrfResponse.json() as { csrfToken: string };
      const response = await fetch("/api/cards/export", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify({ studentId: student.id, format: "pdf", front, back }),
      });
      if (!response.ok) throw new Error((await response.json() as { error?: string }).error ?? "PDF export failed.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${student.studentNumber}-cr80.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "PDF export failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(420px,1fr)_minmax(420px,.9fr)]">
      <section className="app-panel space-y-5">
        <div className="pointer-events-none fixed left-[-2000px] top-0">
          <CardCanvas ref={frontRef} student={student} template={template} orientation={orientation} side="front" settings={settings} />
          <CardCanvas ref={backRef} student={student} template={template} orientation={orientation} side="back" settings={settings} />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="app-eyebrow">LIVE CARD CANVAS</p>
            <h2 className="mt-1 text-xl font-semibold text-foreground">{student.studentNumber}</h2>
          </div>
          <div className="flex rounded-xl bg-muted p-1">
            {(["front", "back"] as const).map((value) => (
              <button key={value} type="button" className={`rounded-lg px-3 py-2 text-xs font-bold capitalize ${side === value ? "bg-background text-primary shadow-sm" : "text-muted-foreground"}`} onClick={() => setSide(value)}>
                {value}
              </button>
            ))}
          </div>
        </div>
        <div className="grid min-h-[560px] place-items-center overflow-auto rounded-2xl border border-border bg-muted/40 p-5">
          <div className={orientation === "landscape" ? "scale-[.68] sm:scale-[.78] lg:scale-[.88] xl:scale-[.78] 2xl:scale-[.86]" : "scale-[.58] sm:scale-[.64]"}>
            {side === "front" ? (
              <CardCanvas student={student} template={template} orientation={orientation} side="front" settings={settings} />
            ) : (
              <CardCanvas student={student} template={template} orientation={orientation} side="back" settings={settings} />
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={() => void downloadPng("front")}><Download className="mr-2 h-4 w-4" />Front PNG</Button>
          <Button type="button" variant="outline" disabled={busy} onClick={() => void downloadPng("back")}><Download className="mr-2 h-4 w-4" />Back PNG</Button>
          <Button type="button" disabled={busy} onClick={() => void exportPdf()}>
            {busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            300 DPI PDF
          </Button>
        </div>
        {notice && <p className="form-error" role="alert">{notice}</p>}
      </section>

      <aside className="space-y-5">
        <section className="app-panel">
          <h2 className="text-lg font-semibold text-foreground">Card settings</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="form-label">Template</span>
              <select className="form-input mt-2" value={template} onChange={(event) => setTemplate(event.target.value as CardTemplate)}>
                {CARD_TEMPLATES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="form-label">Orientation</span>
              <select className="form-input mt-2" value={orientation} onChange={(event) => setOrientation(event.target.value as CardOrientation)}>
                <option value="landscape">Landscape · CR80</option>
                <option value="portrait">Portrait</option>
              </select>
            </label>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {CARD_TEMPLATES.map((item) => (
              <button key={item.id} type="button" className={`rounded-xl border p-3 text-left ${template === item.id ? "border-primary ring-2 ring-primary/15" : "border-border"}`} onClick={() => setTemplate(item.id)}>
                <span className={`mb-2 block h-12 rounded-lg ${item.id === "classic" ? "bg-white ring-1 ring-border" : item.id === "modern" ? "bg-gradient-to-br from-white to-forest-700" : "bg-forest-950"}`} />
                <span className="block text-xs font-bold text-foreground">{item.name}</span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <Card3DPreview student={student} template={template} orientation={orientation} settings={settings} />
        </section>
        <section className="app-panel">
          <CardLifecycleActions cardId={cardId} initialStatus={cardStatus} />
        </section>
      </aside>
    </div>
  );
}
