"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";

type Initial = {
  validityYears: number;
  defaultTemplate: "classic" | "modern" | "dark";
  signatoryName: string;
  signatureDataUrl: string;
  studentIdFormat: string;
  universityName: string;
  universityNameAm: string;
  dataRetentionDays: number;
};

export function CardSettingsForm({ initial }: { initial: Initial }) {
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function update(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: name === "validityYears" ? Number(value) : value }));
  }

  async function readSignature(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 350_000) {
      setNotice("Signature must be PNG, JPEG, or WebP and no larger than 350 KB.");
      return;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Signature could not be read."));
      reader.readAsDataURL(file);
    }).catch((error: unknown) => {
      setNotice(error instanceof Error ? error.message : "Signature could not be read.");
      return "";
    });
    if (dataUrl) setValues((current) => ({ ...current, signatureDataUrl: dataUrl }));
  }

  async function save() {
    setBusy(true);
    setNotice("");
    try {
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Could not secure this settings request.");
      const { csrfToken } = await csrfResponse.json() as { csrfToken: string };
      const response = await fetch("/api/settings/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify(values),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Card settings could not be saved.");
      setNotice("Card settings saved.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Card settings could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="app-panel space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="form-label">Validity period</span>
          <select className="form-input mt-2" name="validityYears" value={values.validityYears} onChange={update}>
            {Array.from({ length: 10 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1} {index === 0 ? "year" : "years"}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="form-label">Default template</span>
          <select className="form-input mt-2" name="defaultTemplate" value={values.defaultTemplate} onChange={update}>
            <option value="classic">Classic</option>
            <option value="modern">Modern</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </div>
      <label className="block">
        <span className="form-label">Identity data retention (days)</span>
        <input className="form-input mt-2" name="dataRetentionDays" type="number" min="30" max="3650" value={values.dataRetentionDays} onChange={update} />
        <span className="mt-1 block text-xs text-muted-foreground">Retention policy for inactive student records and logs.</span>
      </label>
      <label className="block">
        <span className="form-label">Registrar signatory name</span>
        <input className="form-input mt-2" name="signatoryName" value={values.signatoryName} onChange={update} maxLength={160} />
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="form-label">Student ID format</span>
          <input className="form-input mt-2" name="studentIdFormat" value={values.studentIdFormat} onChange={update} maxLength={120} />
          <span className="mt-1 block text-xs text-muted-foreground">Tokens: {"{YEAR}"} {"{COLLEGE}"} {"{SEQ}"} {"{SEQ:n}"}</span>
        </label>
        <label className="block">
          <span className="form-label">University name</span>
          <input className="form-input mt-2" name="universityName" value={values.universityName} onChange={update} maxLength={160} />
        </label>
      </div>
      <label className="block">
        <span className="form-label">University name (Amharic)</span>
        <input className="form-input mt-2" name="universityNameAm" value={values.universityNameAm} onChange={update} maxLength={160} />
      </label>
      <div className="rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-center gap-4">
          {values.signatureDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="h-20 max-w-[240px] object-contain" src={values.signatureDataUrl} alt="Signature preview" />
          ) : <div className="grid h-20 w-[240px] place-items-center rounded-lg bg-muted text-xs text-muted-foreground">No signature uploaded</div>}
          <div>
            <input ref={fileRef} className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void readSignature(event)} />
            <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>Upload signature</Button>
            <p className="mt-2 text-xs text-muted-foreground">PNG, JPEG, or WebP · 350 KB maximum</p>
          </div>
        </div>
      </div>
      {notice && <p className={notice.includes("saved") ? "text-sm text-primary" : "form-error"} role="status">{notice}</p>}
      <div className="flex justify-end border-t border-border pt-5">
        <Button type="button" disabled={busy} onClick={() => void save()}>
          {busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save card settings
        </Button>
      </div>
    </section>
  );
}
