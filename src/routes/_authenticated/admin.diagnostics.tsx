import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity, AlertCircle, AlertTriangle, ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight,
  Clock3, Copy, ExternalLink, Filter, Layers3, RefreshCw, Search, Server, ShieldCheck,
  Signal, TerminalSquare, X,
} from "lucide-react";
import { getErrorMonitoringData } from "@/lib/error-diagnostics.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/diagnostics")({
  ssr: false,
  beforeLoad: async () => {
    const { data: userData, error } = await supabase.auth.getUser();
    if (error || !userData.user) throw new Error("Administrator authentication required.");
    const { data: roles, error: roleError } = await supabase.from("user_roles").select("role").eq("user_id", userData.user.id);
    if (roleError || !(roles ?? []).some((role) => role.role === "admin")) throw new Error("Administrator access required.");
    const { data: aal, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalError || aal?.currentLevel !== "aal2") throw new Error("Multi-factor verification required.");
  },
  head: () => ({ meta: [{ title: "Observability Center — CodeForgeDev" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ObservabilityCenter,
});

type Incident = {
  request_id: string; error_code: string; http_status: number; route: string; method: string;
  source: string; severity: string; summary: string; diagnostic_details: Record<string, unknown>;
  deployment_id: string | null; created_at: string;
};
type Payload = { incidents: Incident[]; total: number; page: number; pageSize: number; metrics: { critical: number | null; errors: number | null; last24h: number | null } };

function ObservabilityCenter() {
  const [rows, setRows] = useState<Incident[]>([]);
  const [total, setTotal] = useState(0);
  const [metrics, setMetrics] = useState<Payload["metrics"]>({ critical: null, errors: null, last24h: null });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [source, setSource] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Incident | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const pageSize = 25;

  const load = useCallback(async (nextPage = page) => {
    setLoading(true); setError("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your administrator session has expired. Sign in again.");
      const result = await getErrorMonitoringData({ data: {
        accessToken: token, page: nextPage, pageSize, search: appliedSearch, severity, source,
      } }) as Payload;
      setRows(result.incidents); setTotal(result.total); setMetrics(result.metrics); setLastUpdated(new Date());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load monitoring data.");
    } finally { setLoading(false); }
  }, [page, appliedSearch, severity, source]);

  useEffect(() => { void load(page); }, [load, page]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setPage(1); setAppliedSearch(search.trim());
  };
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const codeGroups = useMemo(() => {
    const groups = new Map<string, number>();
    rows.forEach((row) => groups.set(row.error_code, (groups.get(row.error_code) ?? 0) + 1));
    return [...groups.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [rows]);

  return <div className="min-h-screen bg-[#080d0b] text-[#e7f0e9]">
    <header className="sticky top-0 z-30 border-b border-emerald-100/10 bg-[#080d0b]/90 backdrop-blur-xl">
      <div className="mx-auto flex min-h-16 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-emerald-300/20 bg-emerald-300/10 text-emerald-300"><Activity className="h-5 w-5"/></div>
          <div className="min-w-0"><p className="truncate text-sm font-semibold tracking-wide">CodeForgeDev <span className="text-emerald-300">Observability</span></p><p className="text-[10px] uppercase tracking-[.2em] text-emerald-100/40">Private system console</p></div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden items-center gap-1.5 text-xs text-emerald-200/60 sm:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400"/> Admin secured</span>
          <Button size="sm" variant="outline" className="border-emerald-100/15 bg-white/[.03] text-emerald-50 hover:bg-white/[.08]" onClick={() => void load(page)} disabled={loading}><RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}/>Refresh</Button>
          <Link to="/admin" className="hidden text-xs text-emerald-100/60 hover:text-emerald-200 sm:inline-flex">Control Center ↗</Link>
        </div>
      </div>
    </header>
    <div className="mx-auto grid max-w-[1600px] lg:grid-cols-[230px_minmax(0,1fr)]">
      <aside className="hidden min-h-[calc(100vh-64px)] border-r border-emerald-100/10 px-4 py-7 lg:block">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[.2em] text-emerald-100/35">Monitor</p>
        <div className="space-y-1">
          <a href="#overview" className="flex items-center gap-3 rounded-xl bg-emerald-300/10 px-3 py-2.5 text-sm text-emerald-200"><Activity className="h-4 w-4"/>Overview</a>
          <a href="#incidents" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-emerald-100/55 hover:bg-white/5 hover:text-white"><AlertCircle className="h-4 w-4"/>Incident explorer</a>
          <a href="#error-codes" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-emerald-100/55 hover:bg-white/5 hover:text-white"><Layers3 className="h-4 w-4"/>Error catalogue</a>
        </div>
        <div className="mt-10 rounded-xl border border-emerald-100/10 bg-white/[.025] p-3">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-100/70"><ShieldCheck className="h-4 w-4 text-emerald-300"/>Private diagnostics</div>
          <p className="mt-2 text-[11px] leading-5 text-emerald-100/40">Incident details and technical traces are visible only to authorized administrators.</p>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3" id="overview">
          <div><Link to="/admin" className="mb-3 inline-flex items-center gap-1.5 text-xs text-emerald-100/45 hover:text-emerald-200 lg:hidden"><ArrowLeft className="h-3.5 w-3.5"/>Back to Admin</Link>
            <p className="font-mono text-[10px] uppercase tracking-[.22em] text-emerald-300">System observability / production</p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Error monitoring</h1>
            <p className="mt-2 max-w-2xl text-sm text-emerald-100/45">A centralized view of recorded application incidents, request references and deployment context.</p>
          </div>
          <div className="text-right text-[11px] text-emerald-100/35">{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for data"}</div>
        </div>

        {error && <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/[.07] p-4 text-sm text-red-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/>{error}</div>}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric icon={<Layers3/>} label="Recorded incidents" value={total.toLocaleString()} note="Matching current filters"/>
          <Metric icon={<AlertTriangle/>} label="Critical incidents" value={metrics.critical?.toLocaleString() ?? "—"} note="All recorded critical events" tone="red"/>
          <Metric icon={<AlertCircle/>} label="Error incidents" value={metrics.errors?.toLocaleString() ?? "—"} note="All recorded error events" tone="amber"/>
          <Metric icon={<Clock3/>} label="Last 24 hours" value={metrics.last24h?.toLocaleString() ?? "—"} note="Recorded in the past 24 hours" tone="blue"/>
        </section>

        <section className="mt-8 grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(260px,.7fr)]">
          <div className="rounded-2xl border border-emerald-100/10 bg-[#0d1511] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">Incident activity</h2><p className="mt-1 text-xs text-emerald-100/40">Latest recorded incidents on this page</p></div><Signal className="h-4 w-4 text-emerald-300/70"/></div>
            <div className="mt-5 flex h-24 items-end gap-1.5">
              {Array.from({length: 24}, (_, i) => {
                const count = rows.filter((row) => Date.now() - new Date(row.created_at).getTime() <= (24-i)*60*60*1000 && Date.now() - new Date(row.created_at).getTime() > (23-i)*60*60*1000).length;
                const max = Math.max(1, ...rows.map(() => 1), count);
                return <div key={i} title={`${count} incidents`} className="min-w-0 flex-1 rounded-t bg-emerald-300/60" style={{height: `${Math.max(5, count / max * 100)}%`}}/>;
              })}
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-emerald-100/30"><span>24h ago</span><span>Now</span></div>
          </div>
          <div id="error-codes" className="rounded-2xl border border-emerald-100/10 bg-[#0d1511] p-4 sm:p-5">
            <h2 className="text-sm font-semibold">Frequent error codes</h2><p className="mt-1 text-xs text-emerald-100/40">Occurrences on the current page</p>
            <div className="mt-4 space-y-3">{codeGroups.length ? codeGroups.map(([code, count]) => <div key={code}><div className="flex justify-between gap-2 text-xs"><span className="truncate font-mono text-emerald-200">{code}</span><span className="text-emerald-100/50">{count}</span></div><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-emerald-300/70" style={{width:`${count / Math.max(1,...codeGroups.map((item)=>item[1]))*100}%`}}/></div></div>) : <p className="py-5 text-xs text-emerald-100/35">No incidents in this page.</p>}</div>
          </div>
        </section>

        <section id="incidents" className="mt-8 overflow-hidden rounded-2xl border border-emerald-100/10 bg-[#0d1511]">
          <div className="border-b border-emerald-100/10 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-semibold">Incident explorer</h2><p className="mt-1 text-xs text-emerald-100/40">Search by Request ID, Error Code, route or summary.</p></div><span className="rounded-full border border-emerald-100/10 px-2.5 py-1 text-[10px] text-emerald-100/45">{total.toLocaleString()} records</span></div>
            <form onSubmit={submitSearch} className="mt-4 grid gap-2 md:grid-cols-[minmax(0,1fr)_150px_150px_auto]">
              <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/35"/><Input value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Request ID, code, route…" className="border-emerald-100/10 bg-black/20 pl-9 text-emerald-50 placeholder:text-emerald-100/25"/></div>
              <select value={severity} onChange={(event)=>{setSeverity(event.target.value);setPage(1);}} className="h-10 rounded-md border border-emerald-100/10 bg-[#101a14] px-3 text-xs text-emerald-50"><option value="all">All severities</option><option value="critical">Critical</option><option value="error">Error</option><option value="warning">Warning</option></select>
              <select value={source} onChange={(event)=>{setSource(event.target.value);setPage(1);}} className="h-10 rounded-md border border-emerald-100/10 bg-[#101a14] px-3 text-xs text-emerald-50"><option value="all">All sources</option><option value="server">Server</option><option value="client">Client</option><option value="router">Router</option><option value="api">API</option><option value="database">Database</option><option value="auth">Auth</option><option value="platform">Platform</option></select>
              <Button type="submit" className="bg-emerald-300 text-[#071009] hover:bg-emerald-200"><Filter className="mr-2 h-3.5 w-3.5"/>Apply</Button>
            </form>
          </div>
          {loading ? <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-emerald-100/45"><RefreshCw className="h-4 w-4 animate-spin"/>Loading incident records…</div> :
          rows.length ? <div className="divide-y divide-emerald-100/[.07]">{rows.map((incident)=><button type="button" key={incident.request_id} onClick={()=>setSelected(incident)} className="grid w-full gap-3 px-4 py-4 text-left transition hover:bg-white/[.025] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-5">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs text-emerald-300">{incident.error_code}</span><Severity value={incident.severity}/><span className="text-[10px] text-emerald-100/35">{incident.http_status}</span></div><p className="mt-1 truncate text-sm font-medium text-emerald-50">{incident.summary}</p><p className="mt-1 truncate font-mono text-[10px] text-emerald-100/35">{incident.method} {incident.route} · {incident.source}</p></div>
            <div className="flex items-center justify-between gap-3 sm:justify-end"><span className="text-[11px] text-emerald-100/40">{new Date(incident.created_at).toLocaleString()}</span><ChevronRight className="h-4 w-4 text-emerald-100/30"/></div>
          </button>)}</div> : <div className="flex min-h-40 flex-col items-center justify-center px-4 text-center"><CheckCircle2 className="h-7 w-7 text-emerald-300/60"/><p className="mt-3 text-sm text-emerald-50/70">No matching incidents</p><p className="mt-1 text-xs text-emerald-100/35">There are no records for the current filters.</p></div>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100/10 px-4 py-3 sm:px-5"><span className="text-[11px] text-emerald-100/40">Page {page} of {pages} · {pageSize} per page</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={page<=1||loading} onClick={()=>setPage((p)=>Math.max(1,p-1))} className="border-emerald-100/10 text-emerald-100"><ChevronLeft className="mr-1 h-3.5 w-3.5"/>Previous</Button><Button size="sm" variant="outline" disabled={page>=pages||loading} onClick={()=>setPage((p)=>Math.min(pages,p+1))} className="border-emerald-100/10 text-emerald-100">Next<ChevronRight className="ml-1 h-3.5 w-3.5"/></Button></div></div>
        </section>
        <footer className="mt-7 flex flex-wrap items-center justify-between gap-2 text-[10px] text-emerald-100/25"><span>CodeForgeDev Observability · Restricted administrator access</span><span>Incident records reflect telemetry successfully persisted by the application.</span></footer>
      </main>
    </div>
    {selected && <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm" role="presentation" onClick={()=>setSelected(null)}><section role="dialog" aria-modal="true" aria-label="Incident details" onClick={(event)=>event.stopPropagation()} className="h-full w-full max-w-2xl overflow-y-auto border-l border-emerald-100/10 bg-[#0b120e] p-5 shadow-2xl sm:p-7">
      <div className="flex items-start justify-between gap-3"><div><p className="font-mono text-xs text-emerald-300">{selected.error_code}</p><h2 className="mt-2 text-xl font-semibold">Incident details</h2><p className="mt-1 text-xs text-emerald-100/40">{new Date(selected.created_at).toLocaleString()}</p></div><Button size="icon" variant="ghost" onClick={()=>setSelected(null)} aria-label="Close details"><X className="h-5 w-5"/></Button></div>
      <div className="mt-6 grid grid-cols-2 gap-3"><Detail label="HTTP status" value={String(selected.http_status)}/><Detail label="Severity" value={selected.severity}/><Detail label="Source" value={selected.source}/><Detail label="Method" value={selected.method}/><Detail label="Route" value={selected.route}/><Detail label="Deployment" value={selected.deployment_id ?? "Not recorded"}/></div>
      <div className="mt-4 rounded-xl border border-emerald-100/10 bg-white/[.025] p-4"><p className="text-[10px] uppercase tracking-widest text-emerald-100/35">Request ID</p><div className="mt-2 flex items-start justify-between gap-2"><code className="break-all text-xs text-emerald-200">{selected.request_id}</code><button onClick={()=>void navigator.clipboard.writeText(selected.request_id)} aria-label="Copy Request ID" className="shrink-0 text-emerald-300"><Copy className="h-4 w-4"/></button></div></div>
      <div className="mt-4 rounded-xl border border-emerald-100/10 bg-white/[.025] p-4"><p className="text-[10px] uppercase tracking-widest text-emerald-100/35">Incident summary</p><p className="mt-2 text-sm">{selected.summary}</p></div>
      <div className="mt-4"><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-emerald-100/65"><TerminalSquare className="h-4 w-4 text-emerald-300"/>Private diagnostic payload</div><pre className="max-h-[55vh] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-emerald-100/10 bg-black/30 p-4 text-[11px] leading-5 text-emerald-100/70">{JSON.stringify(selected.diagnostic_details,null,2)}</pre></div>
    </section></div>}
  </div>;
}

function Metric({icon,label,value,note,tone="green"}:{icon:React.ReactNode;label:string;value:string;note:string;tone?:string}) {
  const colors:Record<string,string>={green:"text-emerald-300",red:"text-red-300",amber:"text-amber-300",blue:"text-sky-300"};
  return <div className="rounded-2xl border border-emerald-100/10 bg-[#0d1511] p-4"><div className="flex items-center justify-between"><span className="text-xs text-emerald-100/50">{label}</span><span className={`h-4 w-4 ${colors[tone]}`}>{icon}</span></div><p className="mt-3 font-display text-3xl font-semibold">{value}</p><p className="mt-1 text-[10px] text-emerald-100/30">{note}</p></div>;
}
function Severity({value}:{value:string}) { const color=value==="critical"?"border-red-300/20 bg-red-300/10 text-red-200":value==="warning"?"border-amber-300/20 bg-amber-300/10 text-amber-200":"border-orange-300/20 bg-orange-300/10 text-orange-200"; return <span className={`rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-wider ${color}`}>{value}</span>; }
function Detail({label,value}:{label:string;value:string}) { return <div className="min-w-0 rounded-xl border border-emerald-100/10 bg-white/[.025] p-3"><p className="text-[9px] uppercase tracking-widest text-emerald-100/35">{label}</p><p className="mt-1 break-all text-xs text-emerald-50/80">{value}</p></div>; }
