"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ForgotPasswordForm() {
  const [identifier, setIdentifier] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });
      const result = await response.json() as { message?: string; error?: string };
      setNotice(result.message ?? result.error ?? "Recovery instructions requested.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-6 space-y-5" onSubmit={submit}>
      <label className="block"><span className="form-label">University email or student ID</span><input className="form-input mt-2" value={identifier} onChange={(event) => setIdentifier(event.target.value)} required minLength={3} /></label>
      {notice && <p className="text-sm text-primary" role="status">{notice}</p>}
      <Button className="w-full" type="submit" disabled={busy}>{busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}Send recovery instructions</Button>
    </form>
  );
}
