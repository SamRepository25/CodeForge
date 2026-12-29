import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { redirect } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, Search, ShieldCheck } from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { lookupErrorIncidents } from "@/lib/error-diagnostics.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin/diagnostics")({
  ssr: false,
  beforeLoad: async () => {
    const { data: userData, error } = await supabase.auth.getUser();
    if (error || !userData.user) throw redirect({ to: "/auth" });
    const { data: roles, error: roleError } = await supabase
      .from("user_roles").select("role").eq("user_id", userData.user.id);
    if (roleError || !(roles ?? []).some((role) => role.role === "admin")) {
      throw redirect({ to: "/admin" });
    }
    const { data: aal, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalError || aal?.currentLevel !== "aal2") throw redirect({ to: "/mfa-verify" });
  },
  head: () => ({
    meta: [
      { title: "Error Diagnostics — CodeForgeDev" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ErrorDiagnostics,
});

type Incident = {
  request_id: string;
  error_code: string;
  http_status: number;
  route: string;
  method: string;
  source: string;
  severity: string;
  summary: string;
  diagnostic_details: Record<string, unknown>;
  deployment_id: string | null;
  created_at: string;
};

function ErrorDiagnostics() {
  const { user, loading } = useAuth();
  const [requestId, setRequestId] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const search = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setIncidents([]);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Sign in with the administrator account and complete MFA.");
      const result = (await lookupErrorIncidents({
        data: { accessToken: token, requestId: requestId.trim(), errorCode: errorCode.trim() },
      })) as Incident[];
      setIncidents(result);
      if (result.length === 0) setMessage("No matching incident was found. Check the identifier and try again.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to search incidents.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <SiteLayout><main className="mx-auto flex min-h-[55vh] max-w-5xl items-center justify-center px-5">Verifying administrator access…</main></SiteLayout>;
  if (!user) return <SiteLayout><main className="mx-auto flex min-h-[55vh] max-w-3xl flex-col items-center justify-center px-5 text-center"><ShieldCheck className="h-10 w-10 text-red-400"/><h1 className="mt-4 text-2xl font-semibold">Administrator access required</h1><p className="mt-2 text-sm text-muted-foreground">This diagnostics area is private.</p></main></SiteLayout>;

  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
        <a href="/admin" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4"/> Back to Admin</a>
        <div className="mt-7 flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300"><ShieldCheck className="h-5 w-5"/></div>
          <div><p className="font-mono text-[10px] uppercase tracking-[.2em] text-emerald-300">Private system tools</p><h1 className="mt-1 font-display text-3xl font-semibold">Error diagnostics</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Search a public error reference to inspect its private server-side incident record. Access requires an administrator account with verified MFA.</p></div>
        </div>
        <form onSubmit={search} className="mt-8 grid gap-4 rounded-2xl border border-border bg-card/60 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="grid gap-2 text-sm"><span className="font-medium">Request ID</span><Input value={requestId} onChange={(event) => setRequestId(event.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" /></label>
          <label className="grid gap-2 text-sm"><span className="font-medium">Error Code</span><Input value={errorCode} onChange={(event) => setErrorCode(event.target.value)} placeholder="CFD-SERVER-500" /></label>
          <Button type="submit" disabled={busy || (!requestId.trim() && !errorCode.trim())}><Search className="mr-2 h-4 w-4"/>{busy ? "Searching…" : "Search incidents"}</Button>
        </form>
        {message && <div role="status" className="mt-5 flex items-start gap-2 rounded-xl border border-border bg-card/50 p-4 text-sm text-muted-foreground"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/>{message}</div>}
        <section className="mt-7 space-y-4">
          {incidents.map((incident) => (
            <article key={incident.request_id} className="rounded-2xl border border-border bg-card/50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="font-mono text-xs text-emerald-300">{incident.error_code}</p><h2 className="mt-1 text-lg font-semibold">{incident.summary}</h2></div>
                <span className="rounded-full border border-border px-3 py-1 text-xs">{incident.http_status} · {incident.severity}</span>
              </div>
              <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-xs text-muted-foreground">Request ID</dt><dd className="mt-1 break-all font-mono text-xs">{incident.request_id}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Timestamp</dt><dd className="mt-1">{new Date(incident.created_at).toLocaleString()}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Route / Method</dt><dd className="mt-1 font-mono text-xs">{incident.method} {incident.route}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Source / Deployment</dt><dd className="mt-1">{incident.source} · {incident.deployment_id ?? "Not available"}</dd></div>
              </dl>
              <details className="mt-5 rounded-lg border border-border/70 p-3">
                <summary className="cursor-pointer text-sm font-medium">Private technical details</summary>
                <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words text-xs text-muted-foreground">{JSON.stringify(incident.diagnostic_details, null, 2)}</pre>
              </details>
            </article>
          ))}
        </section>
      </main>
    </SiteLayout>
  );
}
