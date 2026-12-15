"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";
import { toPng } from "html-to-image";
import { CardCanvas } from "@/components/cards/card-canvas";
import { Card3DPreview } from "@/components/cards/card-3d-preview";
import type { CardSettings, CardStudent } from "@/lib/card-design";

export function WalletWorkspace({ student, settings }: { student: CardStudent; settings: CardSettings }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [qr, setQr] = useState("");
  useEffect(() => {
    if (!student.verificationUrl) return;
    let cancelled = false;
    void QRCode.toDataURL(student.verificationUrl, { width: 420, margin: 2, errorCorrectionLevel: "M", color: { dark: "#092318", light: "#ffffff" } })
      .then((url) => { if (!cancelled) setQr(url); });
    return () => { cancelled = true; };
  }, [student.verificationUrl]);

  async function download() {
    if (!cardRef.current) return;
    const url = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
    const link = document.createElement("a");
    link.href = url;
    link.download = `${student.studentNumber}-digital-id.png`;
    link.click();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <section className="app-panel">
        <h2 className="text-lg font-semibold text-foreground">Digital card</h2>
        <div className="mt-5 grid place-items-center overflow-auto rounded-2xl bg-muted/40 p-5">
          <div className="scale-[.68] sm:scale-[.78] lg:scale-[.82]">
            <CardCanvas ref={cardRef} student={student} template={settings.defaultTemplate} orientation="landscape" side="front" settings={settings} />
          </div>
        </div>
        <div className="mt-4"><Card3DPreview student={student} template={settings.defaultTemplate} orientation="landscape" settings={settings} /></div>
        <button type="button" className="mt-4 inline-flex h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground" onClick={() => void download()}><Download className="mr-2 h-4 w-4" />Download PNG</button>
      </section>
      <aside className="app-panel text-center">
        <p className="app-eyebrow">BIG QR</p>
        <h2 className="mt-2 text-lg font-semibold text-foreground">Verify this card</h2>
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="mx-auto mt-5 aspect-square w-full max-w-[360px] rounded-2xl border border-border bg-white p-3" src={qr} alt={`Verification QR for ${student.studentNumber}`} />
        ) : <div className="mt-5 aspect-square rounded-2xl bg-muted" />}
        <p className="mt-4 font-mono text-sm font-bold text-primary">{student.studentNumber}</p>
        <p className="mt-2 text-xs text-muted-foreground">Use a phone camera to open the secure verification page.</p>
      </aside>
    </div>
  );
}
