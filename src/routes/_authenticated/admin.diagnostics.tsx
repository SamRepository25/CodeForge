import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Activity, AlertTriangle, ArrowLeft, Bug, CalendarClock, ChevronLeft, ChevronRight, CircleAlert, Copy, Database, Search, ShieldCheck, Siren, X } from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { getErrorMonitoringData } from "@/lib/error-diagnostics.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/diagnostics")({
  head: () => ({ meta: [{ title: "Observability Center — CodeForgeDev" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ObservabilityCenter,
  errorComponent: DiagnosticsRouteError,
});

type Incident = {
  request_id: string; error_code: string; http_status: number; route: string; method: string;
  source: string; severity: string; summary: string; diagnostic_details: Record<string, unknown>;
  deployment_id: string | null; created_at: string;
};
type MonitoringResult = { incidents: Incident[]; total: number; page: number; pageSize: number; metrics: { critical: number | null; errors: number | null; last24h: number | null } };
const severityStyle: Record<string, string> = {
  critical: "border-red-400/30 bg-red-400/10 text-red-300",
  error: "border-orange-400/30 bg-orange-400/10 text-orange-300",
  warning: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  info: "border-sky-400/30 bg-sky-400/10 text-sky-300",
};

function DiagnosticsRouteError({ reset }: { reset: () => void }) {
  return <SiteLayout showChrome={false}><main className="grid min-h-screen place-items-center bg-[#080d0b] px-5 text-slate-100"><section role="alert" className="w-full max-w-lg rounded-2xl border border-red-400/20 bg-[#0d1511] p-7 text-center"><AlertTriangle className="mx-auto h-8 w-8 text-red-300"/><h1 className="mt-4 font-display text-2xl font-semibold">Observability could not open</h1><p className="mt-2 text-sm text-slate-400">The diagnostics interface encountered an unexpected error. Your incident data remains protected.</p><Button className="mt-5" onClick={reset}>Try again</Button></section></main></SiteLayout>;
}

function ObservabilityCenter() {
  const [data, setData] = useState<MonitoringResult | null>(null);
  const [selected, setSelected] = useState<Incident | null>(null);
  const [search, setSearch] = useState("");
  const [draftSearch, setDraftSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [source, setSource] = useState("all");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [authChecked, setAuthChecked] = useState(false);

  const load = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("No active administrator session was found. Sign in and complete MFA verification, then reopen this page.");
      const result = await getErrorMonitoringData({ data: { accessToken: token, page, pageSize: 25, search, severity, source, since: "" } }) as MonitoringResult;
      if (!result || !Array.isArray(result.incidents) || !result.metrics) throw new Error("The monitoring service returned an unexpected response. Please retry.");
      setData(result);
      setAuthChecked(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load monitoring data.");
      setAuthChecked(true);
    } finally { setBusy(false); }
  }, [page, search, severity, source]);

  useEffect(() => { void load(); }, [load]);
  const codeGroups = useMemo(() => {
    const groups = new Map<string, { count: number; severity: string }>();
    for (const item of data?.incidents ?? []) {
      const current = groups.get(item.error_code);
      groups.set(item.error_code, { count: (current?.count ?? 0) + 1, severity: item.severity });
    }
    return [...groups.entries()].sort((a, b) => b[1].count - a[1].count);
  }, [data?.incidents]);

  return <SiteLayout showChrome={false}>
    <main className="min-h-screen bg-[#080d0b] text-slate-100">
      <header className="sticky top-0 z-30 border-b border-emerald-300/10 bg-[#0a110e]/95 backdrop-blur-xl"><div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-emerald-300/20 bg-emerald-300/10 text-emerald-300"><Activity className="h-5 w-5"/></div><div className="min-w-0"><p className="truncate font-display text-base font-semibold sm:text-lg">CodeForgeDev <span className="text-emerald-300">Observability</span></p><p className="text-[10px] uppercase tracking-[.18em] text-slate-500">Private system console</p></div></div>
        <Button asChild variant="outline" size="sm" className="border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"><a href="/admin"><ArrowLeft className="mr-1.5 h-4 w-4"/>Admin</a></Button>
      </div></header>
      <div className="mx-auto max-w-[1600px] px-4 py-7 sm:px-6 lg:py-9">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="font-mono text-[10px] uppercase tracking-[.24em] text-emerald-300">System observability / Error intelligence</p><h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Error monitoring</h1><p className="mt-2 max-w-2xl text-sm text-slate-400">Investigate application incidents, correlate request references and inspect private diagnostic evidence.</p></div><Button onClick={() => void load()} disabled={busy} variant="outline" className="border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"><Activity className={`mr-2 h-4 w-4 ${busy ? "animate-pulse" : ""}`}/>{busy ? "Refreshing…" : "Refresh data"}</Button></div>

        {error && <div role="alert" className="mb-5 rounded-xl border border-red-400/25 bg-red-400/10 p-4 text-sm text-red-200"><div className="flex items-start gap-3"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/><div className="min-w-0"><p className="font-semibold">{authChecked ? "Monitoring data unavailable" : "Connecting to secure monitoring"}</p><p className="mt-1 break-words text-red-100/80">{error}</p><Button onClick={() => void load()} disabled={busy} size="sm" variant="outline" className="mt-3 border-red-300/20 bg-red-300/10 text-red-100">Retry connection</Button></div></div></div>}

        <section aria-label="Incident metrics" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Metric icon={<Database className="h-4 w-4"/>} label="Recorded incidents" value={data?.total ?? (busy ? "…" : "—")} hint="All stored incident records"/>
          <Metric icon={<Siren className="h-4 w-4"/>} label="Critical incidents" value={data?.metrics.critical ?? "—"} hint="Severity marked critical" danger/>
          <Metric icon={<CircleAlert className="h-4 w-4"/>} label="Errors" value={data?.metrics.errors ?? "—"} hint="Severity marked error"/>
          <Metric icon={<CalendarClock className="h-4 w-4"/>} label="Last 24 hours" value={data?.metrics.last24h ?? "—"} hint="Recently recorded incidents"/>
        </section>

        <div className="mt-7 grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,.75fr)]">
          <section className="min-w-0 rounded-2xl border border-white/10 bg-[#0d1511]"><div className="border-b border-white/10 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-lg font-semibold">Incident explorer</h2><p className="mt-1 text-xs text-slate-500">Search Request IDs, Error Codes, routes and summaries.</p></div><div className="flex items-center gap-3"><span className="text-xs text-slate-500">{data?.total ?? 0} total records</span><Button size="sm" onClick={() => { setSearch(draftSearch.trim()); setPage(1); }} disabled={busy} className="bg-emerald-300 text-[#07100a] hover:bg-emerald-200"><Search className="mr-1.5 h-4 w-4"/>Search</Button></div></div>
            <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_145px_145px]"><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"/><Input value={draftSearch} onChange={(e) => setDraftSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { setSearch(draftSearch.trim()); setPage(1); } }} placeholder="Search Request ID, Error Code, route…" className="border-white/10 bg-black/20 pl-9 text-slate-100 placeholder:text-slate-600"/></div>
              <select aria-label="Filter by severity" value={severity} onChange={(e) => {setSeverity(e.target.value);setPage(1);}} className="h-10 rounded-md border border-white/10 bg-[#111c16] px-3 text-sm text-slate-200"><option value="all">All severities</option><option value="critical">Critical</option><option value="error">Error</option><option value="warning">Warning</option><option value="info">Info</option></select>
              <select aria-label="Filter by source" value={source} onChange={(e) => {setSource(e.target.value);setPage(1);}} className="h-10 rounded-md border border-white/10 bg-[#111c16] px-3 text-sm text-slate-200"><option value="all">All sources</option><option value="server">Server</option><option value="client">Client</option><option value="router">Router</option><option value="api">API</option><option value="database">Database</option><option value="auth">Auth</option><option value="platform">Platform</option></select></div></div>
            <div className="divide-y divide-white/[0.06]">{busy && !data && <div className="p-8 text-center text-sm text-slate-500">Loading incident records securely…</div>}
              {!busy && !error && data?.incidents.length === 0 && <div className="p-10 text-center"><Bug className="mx-auto h-8 w-8 text-slate-600"/><p className="mt-3 text-sm font-medium text-slate-300">No incidents found</p><p className="mt-1 text-xs text-slate-500">No stored records match these filters.</p></div>}
              {data?.incidents.map((incident) => <button key={incident.request_id} onClick={() => setSelected(incident)} className="block w-full min-w-0 p-4 text-left transition hover:bg-white/[0.035]"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-xs font-semibold text-emerald-300">{incident.error_code}</span><span className={`rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-wider ${severityStyle[incident.severity] ?? severityStyle.error}`}>{incident.severity}</span></div><p className="mt-2 break-words text-sm font-medium text-slate-200">{incident.summary}</p><div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500"><span>{incident.http_status}</span><span className="max-w-full break-all font-mono">{incident.method} {incident.route}</span><span>{incident.source}</span><time>{new Date(incident.created_at).toLocaleString()}</time></div><p className="mt-2 break-all font-mono text-[10px] text-slate-600">{incident.request_id}</p></button>)}
            </div><div className="flex items-center justify-between border-t border-white/10 px-4 py-3"><span className="text-xs text-slate-500">Page {page} · {data?.pageSize ?? 25} per page</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={page <= 1 || busy} onClick={() => setPage((p) => Math.max(1,p-1))} className="border-white/10 bg-white/5 text-slate-200"><ChevronLeft className="h-4 w-4"/>Previous</Button><Button size="sm" variant="outline" disabled={!data || page * data.pageSize >= data.total || busy} onClick={() => setPage((p) => p+1)} className="border-white/10 bg-white/5 text-slate-200">Next<ChevronRight className="h-4 w-4"/></Button></div></div></section>
          <aside className="min-w-0 space-y-5"><section className="rounded-2xl border border-white/10 bg-[#0d1511] p-4 sm:p-5"><div className="flex items-center justify-between"><div><h2 className="font-display text-base font-semibold">Error codes in results</h2><p className="mt-1 text-xs text-slate-500">Distinct codes on the current result page</p></div><Bug className="h-4 w-4 text-emerald-300"/></div>{codeGroups.length ? <div className="mt-4 space-y-3">{codeGroups.map(([code,info]) => <button key={code} onClick={() => {setDraftSearch(code);setSearch(code);setPage(1);}} className="flex w-full items-center justify-between gap-3 text-left"><span className="min-w-0 break-all font-mono text-xs text-slate-300">{code}</span><span className="shrink-0 rounded-md bg-white/[0.06] px-2 py-1 text-xs text-slate-400">{info.count}</span></button>)}</div> : <p className="mt-4 text-sm text-slate-500">{busy ? "Loading error codes…" : "No recorded error codes in these results."}</p>}</section>
            <section className="rounded-2xl border border-emerald-300/15 bg-gradient-to-br from-emerald-300/[0.08] to-transparent p-4 sm:p-5"><ShieldCheck className="h-5 w-5 text-emerald-300"/><h2 className="mt-3 font-semibold">Private diagnostics</h2><p className="mt-1 text-xs leading-5 text-slate-400">Stack traces, technical payloads and request context are available only to verified administrators. Access is checked by the server on every request.</p></section></aside>
        </div>
        {selected && <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm" onClick={() => setSelected(null)}><section role="dialog" aria-modal="true" aria-label="Incident details" onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-2xl overflow-y-auto border-l border-white/10 bg-[#0a110e] shadow-2xl"><div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#0a110e]/95 px-5 py-4 backdrop-blur"><div><p className="text-[10px] uppercase tracking-[.2em] text-emerald-300">Incident investigation</p><h2 className="mt-1 font-display text-lg font-semibold">Full incident details</h2></div><Button size="icon" variant="ghost" onClick={() => setSelected(null)} aria-label="Close details"><X className="h-5 w-5"/></Button></div>
          <div className="space-y-5 p-5 sm:p-6"><div><span className={`rounded-full border px-3 py-1 text-xs uppercase ${severityStyle[selected.severity] ?? severityStyle.error}`}>{selected.severity}</span><h3 className="mt-4 break-words font-display text-2xl font-bold">{selected.summary}</h3><p className="mt-2 font-mono text-sm text-emerald-300">{selected.error_code}</p></div>
            <dl className="grid gap-3 sm:grid-cols-2">{[["Request ID",selected.request_id],["HTTP status",String(selected.http_status)],["Route",selected.route],["Method",selected.method],["Source",selected.source],["Timestamp",new Date(selected.created_at).toLocaleString()],["Deployment",selected.deployment_id ?? "Not recorded"]].map(([label,value]) => <div key={label} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.025] p-3"><dt className="text-[10px] uppercase tracking-wider text-slate-500">{label}</dt><dd className="mt-1 flex min-w-0 items-start justify-between gap-2 break-all text-xs text-slate-200"><span>{value}</span><button aria-label={`Copy ${label}`} onClick={() => void navigator.clipboard?.writeText(value)} className="shrink-0 text-slate-500 hover:text-emerald-300"><Copy className="h-3.5 w-3.5"/></button></dd></div>)}</dl>
            <div className="rounded-xl border border-white/10"><div className="border-b border-white/10 px-4 py-3 text-sm font-semibold">Private technical evidence</div><pre className="max-h-[55vh] overflow-auto whitespace-pre-wrap break-words p-4 text-xs leading-5 text-slate-300">{JSON.stringify(selected.diagnostic_details, null, 2)}</pre></div></div></section></div>}
      </div>
    </main>
  </SiteLayout>;
}

function Metric({ icon, label, value, hint, danger = false }: { icon: ReactNode; label: string; value: number | string; hint: string; danger?: boolean }) {
  return <article className="min-w-0 rounded-2xl border border-white/10 bg-[#0d1511] p-4 sm:p-5"><div className="flex items-center justify-between gap-2"><span className="text-xs text-slate-400">{label}</span><span className={danger ? "text-red-300" : "text-emerald-300"}>{icon}</span></div><p className={`mt-3 font-display text-3xl font-bold ${danger ? "text-red-300" : "text-slate-100"}`}>{value}</p><p className="mt-1 text-[11px] text-slate-600">{hint}</p></article>;
}
