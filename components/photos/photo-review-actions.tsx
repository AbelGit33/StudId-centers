"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PhotoReviewActions({ photoId }: { photoId: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function review(decision: "approve" | "reject") {
    setError("");
    if (decision === "reject" && !reason.trim()) {
      setError("Enter a reason before rejecting this photo.");
      return;
    }
    setBusy(true);
    try {
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Could not start a secure request. Refresh and retry.");
      const { csrfToken } = await csrfResponse.json() as { csrfToken: string };
      const response = await fetch(`/api/photos/${photoId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify({ decision, reason: reason.trim() || undefined }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Photo review failed.");
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Photo review failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="form-label">Rejection reason</span>
        <textarea
          className="form-input mt-2 min-h-20 resize-y"
          maxLength={500}
          placeholder="Required only when rejecting"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </label>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={busy} onClick={() => void review("approve")}>
          {busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
          Approve
        </Button>
        <Button type="button" variant="destructive" disabled={busy} onClick={() => void review("reject")}>
          <X className="mr-2 h-4 w-4" />Reject with reason
        </Button>
      </div>
    </div>
  );
}
