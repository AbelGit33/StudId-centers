"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReplacementReviewActions({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [reviewNote, setReviewNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function review(decision: "approve" | "reject") {
    if (decision === "reject" && !reviewNote.trim()) {
      setError("A rejection reason is required.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Could not secure this request.");
      const { csrfToken } = await csrfResponse.json() as { csrfToken: string };
      const response = await fetch(`/api/replacements/${requestId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify({ decision, reviewNote: reviewNote.trim() || undefined }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Replacement review failed.");
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Replacement review failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 border-t border-border pt-5">
      <label className="block"><span className="form-label">Registrar review note</span><textarea className="form-input mt-2 min-h-20" value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} maxLength={1000} placeholder="Required when rejecting" /></label>
      {error && <p className="mt-2 text-sm text-destructive" role="alert">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" disabled={busy} onClick={() => void review("approve")}>{busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}Approve & reissue</Button>
        <Button type="button" variant="destructive" disabled={busy} onClick={() => void review("reject")}><X className="mr-2 h-4 w-4" />Reject</Button>
      </div>
    </div>
  );
}
