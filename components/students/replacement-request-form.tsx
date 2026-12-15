"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { LoaderCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReplacementRequestForm() {
  const router = useRouter();
  const [requestType, setRequestType] = useState("LOST");
  const [reason, setReason] = useState("");
  const [document, setDocument] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function submit() {
    if (reason.trim().length < 10) {
      setNotice("Explain the replacement reason in at least 10 characters.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Could not secure this request.");
      const { csrfToken } = await csrfResponse.json() as { csrfToken: string };
      const form = new FormData();
      form.set("requestType", requestType);
      form.set("reason", reason.trim());
      if (document) form.set("document", document);
      const response = await fetch("/api/students/replacement", {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
        body: form,
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Replacement request failed.");
      setReason("");
      setDocument(null);
      setNotice("Replacement request submitted to the Registrar.");
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Replacement request failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="form-label">Request type</span><select className="form-input mt-2" value={requestType} onChange={(event) => setRequestType(event.target.value)}><option value="LOST">Lost card</option><option value="DAMAGED">Damaged card</option><option value="NAME_CHANGE">Name change</option></select></label>
        <label><span className="form-label">Supporting document (optional)</span><input className="form-input mt-2" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(event: ChangeEvent<HTMLInputElement>) => setDocument(event.target.files?.[0] ?? null)} /></label>
      </div>
      <label className="block"><span className="form-label">Reason</span><textarea className="form-input mt-2 min-h-24" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={1000} placeholder="Describe what happened and why a replacement is needed." /></label>
      {notice && <p className="text-sm text-primary" role="status">{notice}</p>}
      <Button type="button" disabled={busy} onClick={() => void submit()}>{busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}Submit replacement request</Button>
    </div>
  );
}
