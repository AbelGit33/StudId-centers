"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Overview = {
  kpis: {
    totalStudents: number;
    issuedCards: number;
    pendingApprovals: number;
    expiringIn30Days: number;
    scansToday: number;
  };
  registrations: Array<{ month: string; registrations: number }>;
  studentsByCollege: Array<{ name: string; value: number }>;
  verification: Array<{ name: string; value: number }>;
  statusDistribution: Array<{ name: string; value: number }>;
  queues: {
    pendingApprovals: number;
    printQueue: number;
    lostRequests: number;
    expiring: Array<{ id: string; cardNumber: string; studentNumber: string; name: string; expiresAt: string | null }>;
  };
};

type LiveEvent = { type: "scan" | "audit"; createdAt: string; title: string; detail: string };

function AnimatedNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      const frame = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(frame);
    }
    let frame = 0;
    const start = performance.now();
    const duration = 650;
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / duration);
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{shown.toLocaleString()}</>;
}

const chartColors = ["#185939", "#dfa32a", "#51aa76", "#88c9a0", "#965d1c", "#2c8a58", "#bd7e1d", "#133b28"];

export function LiveDashboard({ initial }: { initial: Overview }) {
  const [overview, setOverview] = useState(initial);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [live, setLive] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const refresh = async () => {
      try {
        const response = await fetch("/api/admin/overview", { cache: "no-store" });
        if (response.ok) setOverview(await response.json() as Overview);
      } catch {
        // The next SSE event retries the refresh.
      }
    };
    const source = new EventSource("/api/admin/events");
    eventSourceRef.current = source;
    source.onopen = () => setLive(true);
    source.onerror = () => setLive(false);
    source.addEventListener("activity", (event) => {
      const data = JSON.parse((event as MessageEvent).data) as LiveEvent;
      setEvents((current) => [data, ...current].slice(0, 12));
      void refresh();
    });
    return () => {
      source.close();
      eventSourceRef.current = null;
    };
  }, []);

  const kpis = [
    { label: "Total students", value: overview.kpis.totalStudents, href: "/app/students" },
    { label: "IDs issued", value: overview.kpis.issuedCards, href: "/app/print-queue" },
    { label: "Pending photo approvals", value: overview.kpis.pendingApprovals, href: "/app/photos" },
    { label: "Expiring in 30 days", value: overview.kpis.expiringIn30Days, href: "/app/admin" },
    { label: "Scans today", value: overview.kpis.scansToday, href: "/app/verify" },
  ];

  async function renewExpiring() {
    try {
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) return;
      const { csrfToken } = await csrfResponse.json() as { csrfToken: string };
      const response = await fetch("/api/admin/renew-expiring", {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
      });
      if (response.ok) {
        const result = await response.json() as { renewed: number };
        setOverview((current) => ({
          ...current,
          kpis: { ...current.kpis, expiringIn30Days: 0 },
          queues: { ...current.queues, expiring: [] },
        }));
        const renewalEvent: LiveEvent = { type: "audit", createdAt: new Date().toISOString(), title: "ID_CARD_BULK_RENEW", detail: `Renewed ${result.renewed} expiring cards` };
        setEvents((current) => [renewalEvent, ...current].slice(0, 12));
      }
    } catch {
      // Keep the dashboard visible if renewal fails.
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="app-eyebrow">SYSTEM OVERVIEW</p>
          <h1 className="app-page-title">Good day, Administrator.</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-xs font-semibold text-muted-foreground">
          <span className={`h-2 w-2 rounded-full ${live ? "bg-emerald-500" : "bg-amber-500"}`} />
          {live ? "Live" : "Reconnecting"}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((kpi) => (
          <Link className="app-stat-card transition-transform hover:-translate-y-1" href={kpi.href} key={kpi.label}>
            <p className="text-3xl font-semibold tracking-tight text-foreground"><AnimatedNumber value={kpi.value} /></p>
            <p className="mt-2 text-sm text-muted-foreground">{kpi.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="app-panel min-h-[360px]">
          <h2 className="text-lg font-semibold text-foreground">Registrations over time</h2>
          <p className="mt-1 text-sm text-muted-foreground">Students registered in the last 12 months</p>
          <div className="mt-5 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={overview.registrations}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="registrations" stroke="#185939" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="app-panel min-h-[360px]">
          <h2 className="text-lg font-semibold text-foreground">Students by college</h2>
          <p className="mt-1 text-sm text-muted-foreground">Current student distribution</p>
          <div className="mt-5 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.studentsByCollege} layout="vertical" margin={{ left: 18, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 9 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#185939" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
        <section className="app-panel min-h-[330px]">
          <h2 className="text-lg font-semibold text-foreground">Verification outcome</h2>
          <div className="mt-3 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={overview.verification} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={3}>
                  {overview.verification.map((entry, index) => <Cell key={entry.name} fill={entry.name === "Success" ? "#16845a" : "#c83e46"} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="app-panel min-h-[330px]">
          <h2 className="text-lg font-semibold text-foreground">Student status distribution</h2>
          <div className="mt-3 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.statusDistribution}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {overview.statusDistribution.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <section className="app-panel">
          <h2 className="text-lg font-semibold text-foreground">Work queues</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Link className="rounded-xl border border-border p-4 hover:border-primary" href="/app/photos"><p className="text-2xl font-bold text-foreground">{overview.queues.pendingApprovals}</p><p className="mt-1 text-xs text-muted-foreground">Pending photo approvals</p></Link>
            <Link className="rounded-xl border border-border p-4 hover:border-primary" href="/app/print-queue"><p className="text-2xl font-bold text-foreground">{overview.queues.printQueue}</p><p className="mt-1 text-xs text-muted-foreground">Ready for print</p></Link>
            <Link className="rounded-xl border border-border p-4 hover:border-primary" href="/app/replacements"><p className="text-2xl font-bold text-foreground">{overview.queues.lostRequests}</p><p className="mt-1 text-xs text-muted-foreground">Lost/replacement requests</p></Link>
          </div>
          <h3 className="mt-5 text-sm font-semibold text-foreground">Expiring in 30 days</h3>
          {overview.queues.expiring.length ? (
            <div className="mt-3 divide-y divide-border">
              {overview.queues.expiring.map((card) => (
                <div className="flex flex-wrap items-center justify-between gap-2 py-3" key={card.id}>
                  <div><p className="text-sm font-semibold text-foreground">{card.name}</p><p className="text-xs text-muted-foreground">{card.studentNumber}</p></div>
                  <p className="text-xs font-semibold text-amber-700">{card.expiresAt}</p>
                </div>
              ))}
            </div>
          ) : <p className="mt-3 text-sm text-muted-foreground">No cards expire in the next 30 days.</p>}
          {overview.queues.expiring.length > 0 && (
            <button type="button" className="mt-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2 text-xs font-bold text-primary" onClick={() => void renewExpiring()}>
              Renew expiring IDs
            </button>
          )}
        </section>
        <section className="app-panel">
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold text-foreground">Live activity feed</h2><span className={`h-2 w-2 rounded-full ${live ? "bg-emerald-500" : "bg-amber-500"}`} /></div>
          {events.length ? (
            <ol className="mt-4 max-h-[360px] space-y-3 overflow-y-auto">
              {events.map((event, index) => (
                <li className="rounded-xl border border-border p-3" key={`${event.createdAt}-${index}`}>
                  <div className="flex items-start justify-between gap-3"><p className="text-xs font-bold text-foreground">{event.title}</p><time className="text-[10px] text-muted-foreground">{new Date(event.createdAt).toLocaleTimeString()}</time></div>
                  <p className="mt-1 text-xs text-muted-foreground">{event.detail}</p>
                </li>
              ))}
            </ol>
          ) : <p className="mt-4 text-sm text-muted-foreground">Waiting for new scans or approvals.</p>}
        </section>
      </div>
    </div>
  );
}
