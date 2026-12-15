"use client";

import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, Flashlight, FlashlightOff, History, LoaderCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

type ScanResult = {
  status: string;
  name?: string;
  studentNumber?: string;
  college?: string;
  department?: string;
  expiry?: string | null;
};

export function ScannerWorkspace() {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const regionId = "inu-qr-reader";
  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(false);
  const [manualId, setManualId] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<ScanResult[]>([]);

  // Load device history after hydration so server and client markup match.
  /* eslint-disable react-hooks/set-state-in-effect -- localStorage is client-only; loading it post-hydration prevents a markup mismatch. */
  useEffect(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem("inu-scan-history") ?? "[]") as ScanResult[];
      setHistory(Array.isArray(stored) ? stored.slice(0, 20) : []);
    } catch {
      setHistory([]);
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    return () => {
      if (scannerRef.current?.isScanning) void scannerRef.current.stop().catch(() => {});
    };
  }, []);

  function feedback(success: boolean) {
    if ("vibrate" in navigator) navigator.vibrate(success ? [80, 40, 80] : [180]);
    try {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = success ? 880 : 180;
      gain.gain.value = 0.05;
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      window.setTimeout(() => { oscillator.stop(); void context.close(); }, 110);
    } catch {
      // Audio feedback is optional.
    }
  }

  function remember(value: ScanResult) {
    setHistory((current) => {
      const next = [value, ...current].slice(0, 20);
      localStorage.setItem("inu-scan-history", JSON.stringify(next));
      return next;
    });
  }

  async function applyResult(value: ScanResult) {
    setResult(value);
    remember(value);
    feedback(value.status === "VALID");
  }

  async function verifyToken(token: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/verify/${encodeURIComponent(token)}`, { cache: "no-store" });
      const value = await response.json() as ScanResult & { error?: string };
      await applyResult(value);
      if (!response.ok) setError(value.error ?? "Verification failed.");
    } catch {
      setError("The verification result could not be loaded.");
    } finally {
      setBusy(false);
    }
  }

  async function startCamera() {
    setBusy(true);
    setError("");
    try {
      const scanner = scannerRef.current ?? new Html5Qrcode(regionId);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 12, qrbox: { width: 280, height: 280 }, aspectRatio: 1 },
        (decodedText) => {
          try {
            const url = new URL(decodedText);
            const token = url.pathname.startsWith("/verify/") ? decodeURIComponent(url.pathname.slice("/verify/".length)) : decodedText;
            void verifyToken(token);
          } catch {
            void verifyToken(decodedText);
          }
        },
        () => {},
      );
      setStarted(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Camera access failed.");
    } finally {
      setBusy(false);
    }
  }

  async function stopCamera() {
    if (scannerRef.current?.isScanning) await scannerRef.current.stop().catch(() => {});
    setStarted(false);
  }

  async function toggleFlash() {
    if (!scannerRef.current?.isScanning) return;
    try {
      const video = document.querySelector<HTMLVideoElement>(`#${regionId} video`);
      const track = video?.srcObject instanceof MediaStream ? video.srcObject.getVideoTracks()[0] : undefined;
      if (!track) throw new Error("Torch control is not available on this camera.");
      await (track as MediaStreamTrack & { applyConstraints(constraints: MediaTrackConstraints): Promise<void> }).applyConstraints({
        advanced: [{ torch: !flash } as MediaTrackConstraints & { torch: boolean }],
      });
      setFlash((value) => !value);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Torch control is unavailable.");
    }
  }

  async function manualLookup() {
    if (!manualId.trim()) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/verify/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: manualId.trim() }),
        cache: "no-store",
      });
      const value = await response.json() as ScanResult & { error?: string };
      await applyResult(value);
      if (!response.ok) setError(value.error ?? "Verification failed.");
    } catch {
      setError("Manual verification failed.");
    } finally {
      setBusy(false);
    }
  }

  const statusColor = result?.status === "VALID"
    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
    : result?.status === "EXPIRED"
      ? "border-amber-500/30 bg-amber-500/10 text-amber-700"
      : "border-red-500/30 bg-red-500/10 text-red-700";

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <header className="text-center">
        <p className="app-eyebrow">INU ID SCANNER</p>
        <h1 className="app-page-title">Verify a student card</h1>
      </header>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]">
        <section className="app-panel">
          <div id={regionId} className="min-h-[320px] overflow-hidden rounded-2xl bg-black" />
          <div className="mt-4 flex flex-wrap gap-2">
            {!started ? (
              <Button type="button" disabled={busy} onClick={() => void startCamera()}><Camera className="mr-2 h-4 w-4" />Start camera</Button>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={() => void stopCamera()}>Stop camera</Button>
                <Button type="button" variant="outline" onClick={() => void toggleFlash()}>
                  {flash ? <FlashlightOff className="mr-2 h-4 w-4" /> : <Flashlight className="mr-2 h-4 w-4" />}
                  {flash ? "Flash off" : "Flashlight"}
                </Button>
              </>
            )}
          </div>
          {busy && <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin" />Checking identity…</p>}
          {error && <p className="form-error mt-3" role="alert">{error}</p>}
          <div className="mt-5 border-t border-border pt-5">
            <label className="form-label" htmlFor="manual-id">Manual ID or card number</label>
            <div className="mt-2 flex gap-2">
              <input id="manual-id" className="form-input" value={manualId} onChange={(event) => setManualId(event.target.value)} placeholder="INU-2026-0001" />
              <Button type="button" disabled={busy || !manualId.trim()} onClick={() => void manualLookup()}><Search className="h-4 w-4" /></Button>
            </div>
          </div>
        </section>
        <aside className="space-y-5">
          {result && (
            <section className={`app-panel border ${statusColor}`} aria-live="polite">
              <p className="text-xs font-bold tracking-[0.16em]">{result.status}</p>
              {result.name && <h2 className="mt-3 text-xl font-bold text-foreground">{result.name}</h2>}
              {result.studentNumber && <p className="mt-1 font-mono text-sm text-primary">{result.studentNumber}</p>}
              {result.college && <p className="mt-3 text-sm text-muted-foreground">{result.college} · {result.department}</p>}
              {result.expiry && <p className="mt-1 text-xs text-muted-foreground">Expires {result.expiry}</p>}
            </section>
          )}
          <section className="app-panel">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground"><History className="h-4 w-4 text-primary" />Local scan history</h2>
            {history.length ? (
              <ol className="mt-4 space-y-2">
                {history.map((item, index) => (
                  <li className="rounded-lg border border-border p-3" key={`${item.studentNumber ?? item.status}-${index}`}>
                    <p className="text-xs font-bold text-foreground">{item.status}</p>
                    {item.studentNumber && <p className="mt-1 text-xs text-muted-foreground">{item.studentNumber}</p>}
                  </li>
                ))}
              </ol>
            ) : <p className="mt-3 text-sm text-muted-foreground">No scans recorded on this device.</p>}
          </section>
        </aside>
      </div>
    </main>
  );
}
