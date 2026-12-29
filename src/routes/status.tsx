import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, AlertTriangle, ArrowLeft, Check, Clock3, Database, ExternalLink, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { getPublicStatus, type PublicServiceCheck, type PublicServiceState } from "@/lib/status.functions";

export const Route = createFileRoute("/status")({
  head: () => ({
    meta: [
      { title: "System Status — CodeForgeDev" },
      { name: "description", content: "Live availability and service health for CodeForgeDev." },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "System Status — CodeForgeDev" },
      { property: "og:description", content: "Live availability and service health for CodeForgeDev." },
      { property: "og:url", content: "https://codeforgedev.vercel.app/status" },
    ],
    links: [{ rel: "canonical", href: "https://codeforgedev.vercel.app/status" }],
  }),
  loader: () => getPublicStatus(),
  component: PublicStatusPage,
});

const stateCopy: Record<PublicServiceState, { label: string; description: string }> = {
  operational: { label: "All systems operational", description: "All monitored services are responding normally." },
  degraded: { label: "Some systems experiencing issues", description: "One or more supporting services are not responding as expected." },
  outage: { label: "Service outage detected", description: "The public website check is currently failing." },
  unknown: { label: "Status temporarily unavailable", description: "One or more checks could not be completed. Please try again shortly." },
  maintenance: { label: "Maintenance in progress", description: "CodeForge is temporarily in maintenance mode. The public status page remains available while the website is being updated." },
};

function StateIcon({ state, className = "h-5 w-5" }: { state: PublicServiceState; className?: string }) {
  if (state === "operational") return <Check className={className} />;
  if (state === "outage") return <XCircle className={className} />;
  return <AlertTriangle className={className} />;
}

function ServiceRow({ check }: { check: PublicServiceCheck }) {
  const stateClass = check.status === "operational"
    ? "border-emerald-300/20 bg-emerald-300/[0.07] text-emerald-200"
    : check.status === "outage"
      ? "border-red-300/20 bg-red-300/[0.07] text-red-200"
      : "border-amber-300/20 bg-amber-300/[0.07] text-amber-200";

  return (
    <article className="flex flex-col gap-3 border-b border-white/[0.07] px-5 py-5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="flex min-w-0 items-start gap-3">
        <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${stateClass}`}>
          <StateIcon state={check.status} className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-100">{check.name}</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">{check.description}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3 pl-12 sm:pl-0">
        <span className="font-mono text-[11px] text-slate-500">
          {check.latencyMs === null ? "Response time unavailable" : `${check.latencyMs} ms`}
        </span>
        <span className={`rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[.12em] ${stateClass}`}>
          {check.status === "unknown" ? "Unknown" : check.status}
        </span>
      </div>
    </article>
  );
}

function PublicStatusPage() {
  const initial = Route.useLoaderData();
  const status = useQuery({
    queryKey: ["public-system-status"],
    queryFn: () => getPublicStatus(),
    initialData: initial,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
  const snapshot = status.data;
  const summary = stateCopy[snapshot.overall];
  const checkedAt = new Date(snapshot.checkedAt);
  const updated = Number.isNaN(checkedAt.getTime())
    ? "Update time unavailable"
    : checkedAt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

  return (
    <SiteLayout>
      <main className="relative flex-1 overflow-hidden bg-[#080d0b] text-slate-100">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-50" style={{
          backgroundImage: "radial-gradient(ellipse at 50% 0%, rgba(117,237,112,.10), transparent 42%), linear-gradient(rgba(183,252,120,.025) 1px, transparent 1px), linear-gradient(90deg, rgba(183,252,120,.025) 1px, transparent 1px)",
          backgroundSize: "auto, 48px 48px, 48px 48px",
        }} />
        <div className="relative mx-auto max-w-4xl px-4 py-12 sm:px-7 sm:py-16 lg:py-20">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-emerald-200">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to CodeForge
          </Link>

          <header className="mt-9">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[.25em] text-emerald-300">CodeForgeDev / Operations</p>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">System status</h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">Live service health and availability information for CodeForgeDev.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a href="#incident-updates" className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/25 bg-emerald-300/[0.07] px-3.5 py-2.5 text-xs font-semibold text-emerald-200 transition hover:border-emerald-300/45 hover:bg-emerald-300/[0.12] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300">
                  <Activity className="h-3.5 w-3.5" /> View what’s happening
                </a>
                <button type="button" onClick={() => void status.refetch()} disabled={status.isFetching} className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.035] px-3.5 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-emerald-300/30 hover:text-emerald-200 disabled:cursor-wait disabled:opacity-60">
                  <RefreshCw className={`h-3.5 w-3.5 ${status.isFetching ? "animate-spin" : ""}`} /> {status.isFetching ? "Checking…" : "Refresh status"}
                </button>
              </div>
            </div>
          </header>

          <section aria-live="polite" className={`mt-8 rounded-2xl border p-5 shadow-[0_24px_80px_rgba(0,0,0,.22)] sm:p-7 ${
            snapshot.overall === "operational"
              ? "border-emerald-300/20 bg-gradient-to-br from-emerald-300/[0.10] to-[#0c1510]"
              : snapshot.overall === "outage"
                ? "border-red-300/25 bg-gradient-to-br from-red-300/[0.10] to-[#160d0d]"
                : "border-amber-300/20 bg-gradient-to-br from-amber-300/[0.09] to-[#15130c]"
          }`}>
            <div className="flex items-start gap-4">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
                snapshot.overall === "operational" ? "bg-emerald-300/10 text-emerald-200" : snapshot.overall === "outage" ? "bg-red-300/10 text-red-200" : "bg-amber-300/10 text-amber-200"
              }`}>
                <StateIcon state={snapshot.overall} className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold sm:text-2xl">{summary.label}</h2>
                <p className="mt-1.5 text-sm leading-6 text-slate-400">{summary.description}</p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.08] pt-4 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5" /> Last checked {updated}</span>
              <span className="inline-flex items-center gap-1.5"><Activity className="h-3.5 w-3.5" /> Auto-refreshes every 60 seconds</span>
            </div>
          </section>

          <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#0c1410]/90">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4 sm:px-6">
              <div><h2 className="font-display text-lg font-semibold">Monitored components</h2><p className="mt-1 text-xs text-slate-500">Live checks of core CodeForge services.</p></div>
              <span className="font-mono text-[10px] text-slate-600">{snapshot.checks.length} services</span>
            </div>
            {snapshot.checks.map((check) => <ServiceRow key={check.id} check={check} />)}
          </section>

          <section className="mt-5 grid gap-4 sm:grid-cols-2">
            <article id="incident-updates" className="scroll-mt-8 rounded-2xl border border-white/10 bg-[#0c1410]/80 p-5">
              <div className="flex items-center gap-2 text-emerald-200"><ShieldCheck className="h-4 w-4" /><h2 className="text-sm font-semibold text-slate-200">What’s happening</h2></div>
              <p className="mt-3 text-xs leading-6 text-slate-500">
                {snapshot.overall === "maintenance"
                  ? "Scheduled or administrative maintenance mode is currently enabled. The main website is temporarily unavailable; this status page remains available for updates."
                  : snapshot.overall === "operational"
                    ? "No active service issues were detected by the latest checks."
                    : "One or more live checks need attention. The component details above show the affected service."}
              </p>
            </article>
            <article className="rounded-2xl border border-white/10 bg-[#0c1410]/80 p-5">
              <div className="flex items-center gap-2 text-emerald-200"><Database className="h-4 w-4" /><h2 className="text-sm font-semibold text-slate-200">Availability history</h2></div>
              <p className="mt-3 text-xs leading-6 text-slate-500">
                Historical uptime percentages are not displayed until continuous monitoring data is available. This page reports live checks only and does not estimate past availability.
              </p>
            </article>
          </section>

          <footer className="mt-9 flex flex-col gap-2 border-t border-white/[0.07] pt-5 text-[11px] text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <span>CodeForgeDev status · Public service information</span>
            <a href="https://codeforgedev.vercel.app/" className="inline-flex items-center gap-1.5 transition hover:text-emerald-200">codeforgedev.vercel.app <ExternalLink className="h-3 w-3" /></a>
          </footer>
        </div>
      </main>
    </SiteLayout>
  );
}
