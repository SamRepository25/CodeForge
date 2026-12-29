import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  type LucideIcon,
  Activity,
  Archive,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  ClipboardList,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  GraduationCap,
  Image as ImageIcon,
  LayoutDashboard,
  Mail,
  Menu,
  MessageCircle,
  Monitor,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Reply,
  Search,
  Settings,
  ShieldCheck,
  Trash,
  Upload,
  Users,
  X,
} from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PostEditor, type PostDraft } from "@/components/PostEditor";
import { SecurityTab } from "@/components/SecurityTab";
import { DevicesPanel } from "@/components/DevicesPanel";
import { getAdminAuditEntries, recordAdminAudit } from "@/lib/admin-audit";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [{ title: "Admin — CodeForge" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: Admin,
});

type ContactAttachment = { id: string; file_name: string; mime_type: string; size_bytes: number; storage_path: string };
type ContactMessage = { id: string; name: string; email: string; subject: string | null; message: string; status: string; created_at: string; contact_attachments: ContactAttachment[] };
type Project = { id: string; title: string; slug: string; description: string; long_description: string | null; image_url: string | null; tags: string[]; category: string | null; github_url: string | null; live_url: string | null; featured: boolean; order_index: number; created_at: string };
type TimelineItem = { id: string; year: string; title: string; org: string; description: string; order_index: number | null };
type MediaFile = { name: string; id: string; updated_at?: string | null; metadata?: { size?: number; mimetype?: string } | null };
type AdminStats = { posts: number; published: number; projects: number; messages: number; unread: number; comments: number; pendingComments: number; views: number };

function formatSettingPreview(value: string | null | undefined) {
  return (value ?? "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(^|\s)#{1,6}\s+/g, "$1")
    .replace(/(^|\s)[>*_-]{1,3}\s+/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/\x60([^\x60]+)\x60/g, "$1")
    .replace(/\n+/g, " ")
    .replace(/\s*\|\s*/g, " • ")
    .replace(/\s+/g, " ")
    .trim();
}

type AdminTab =
  | "overview"
  | "posts"
  | "projects"
  | "education"
  | "experience"
  | "media"
  | "messages"
  | "comments"
  | "engagement"
  | "bookmarks"
  | "analytics"
  | "search"
  | "activity"
  | "settings"
  | "security"
  | "health"
  | "devices"
  | "export"
  | "trash"
  | "profile";

type AdminNavItem = readonly [value: AdminTab, label: string, icon: LucideIcon];
type AdminNavGroup = { readonly label: string; readonly items: readonly AdminNavItem[] };

const navGroups: readonly AdminNavGroup[] = [
  { label: "Overview", items: [["overview", "Dashboard", LayoutDashboard]] },
  { label: "Content", items: [["posts", "Blog", FileText], ["projects", "Projects", Briefcase], ["education", "Education", GraduationCap], ["experience", "Experience", Briefcase], ["media", "Media Library", ImageIcon]] },
  { label: "Communication", items: [["messages", "Messages", Mail], ["comments", "Comments", MessageCircle], ["engagement", "Engagement", ClipboardList], ["bookmarks", "Bookmarks", BookOpen]] },
  { label: "Insights", items: [["analytics", "Analytics", BarChart3], ["search", "Global Search", Search], ["activity", "Audit / Activity", Activity]] },
  { label: "System", items: [["settings", "Website Settings", Settings], ["security", "Security", ShieldCheck], ["health", "System Health", RefreshCw], ["devices", "Devices", Monitor], ["export", "Export", Download], ["trash", "Trash / Recovery", Archive], ["profile", "Admin Profile", Users]] },
];
const navItems: AdminNavItem[] = navGroups.flatMap((group) => group.items);

function Admin() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user, loading: authLoading } = useAuth();
  const access = useQuery({
    queryKey: ["admin-access", user?.id ?? "anonymous"],
    enabled: !authLoading,
    retry: false,
    queryFn: async () => {
      if (!user) return false;
      const { data: roles, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);
      return !error && (roles ?? []).some((role) => role.role === "admin");
    },
  });
  const isAdmin = access.data === true;
  const [tab, setTab] = useState<AdminTab>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const messages = useQuery({ queryKey: ["admin-messages"], queryFn: async () => { const { data, error } = await supabase.from("contact_messages").select("id,name,email,subject,message,status,created_at,contact_attachments(id,file_name,mime_type,size_bytes,storage_path)").order("created_at", { ascending: false }); if (error) throw error; return (data ?? []) as ContactMessage[]; }, enabled: isAdmin });
  const posts = useQuery({ queryKey: ["admin-posts"], queryFn: async () => { const { data, error } = await supabase.from("posts").select("*").order("created_at", { ascending: false }); if (error) throw error; return data ?? []; }, enabled: isAdmin });
  const projects = useQuery({ queryKey: ["admin-projects"], queryFn: async () => { const { data, error } = await supabase.from("projects").select("*").order("order_index", { ascending: true }); if (error) throw error; return (data ?? []) as Project[]; }, enabled: isAdmin });
  const education = useQuery({ queryKey: ["admin-education"], queryFn: async () => { const { data, error } = await supabase.from("education").select("*").order("order_index", { ascending: true }); if (error) throw error; return (data ?? []) as TimelineItem[]; }, enabled: isAdmin });
  const experience = useQuery({ queryKey: ["admin-experience"], queryFn: async () => { const { data, error } = await supabase.from("experience").select("*").order("order_index", { ascending: true }); if (error) throw error; return (data ?? []) as TimelineItem[]; }, enabled: isAdmin });
  const comments = useQuery({ queryKey: ["admin-comments"], queryFn: async () => { const { data, error } = await supabase.from("guest_comments").select("*").order("created_at", { ascending: false }); if (error) throw error; return data ?? []; }, enabled: isAdmin });
  const settings = useQuery({ queryKey: ["admin-site-settings"], queryFn: async () => { const { data, error } = await supabase.from("site_settings").select("*").order("key", { ascending: true }); if (error) throw error; return data ?? []; }, enabled: isAdmin });
  const media = useQuery({ queryKey: ["admin-media"], queryFn: async () => { const { data, error } = await supabase.storage.from("site-media").list("", { limit: 100, sortBy: { column: "updated_at", order: "desc" } }); if (error) throw error; return (data ?? []) as MediaFile[]; }, enabled: isAdmin });
  const refreshAll = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      const results = await Promise.all([
        messages.refetch(),
        posts.refetch(),
        projects.refetch(),
        education.refetch(),
        experience.refetch(),
        comments.refetch(),
        settings.refetch(),
        media.refetch(),
      ]);
      if (results.some((result) => result.isError)) {
        toast.error("Some admin data could not be refreshed.");
      } else {
        toast.success("Admin data refreshed.");
      }
    } catch {
      toast.error("Unable to refresh admin data. Please try again.");
    } finally {
      setIsRefreshing(false);
    }
  };
  const stats: AdminStats = useMemo(() => ({ posts: posts.data?.length ?? 0, published: posts.data?.filter((p) => p.published).length ?? 0, projects: projects.data?.length ?? 0, messages: messages.data?.length ?? 0, unread: messages.data?.filter((m) => m.status === "unread").length ?? 0, comments: comments.data?.length ?? 0, pendingComments: comments.data?.filter((c) => !c.approved).length ?? 0, views: posts.data?.reduce((sum, p) => sum + (p.views ?? 0), 0) ?? 0 }), [posts.data, projects.data, messages.data, comments.data]);
  const recordActivity = async (action: string, resource: string, resourceId?: string) => { if (!user) return; await recordAdminAudit(action, resource, resourceId); };
  const selectTab = (value: string) => setTab(value as AdminTab);

  if (authLoading || access.isLoading) {
    return <SiteLayout><section className="mx-auto flex min-h-[55vh] max-w-3xl flex-col items-center justify-center px-5 text-center">
      <ShieldCheck className="h-10 w-10 text-electric" />
      <h1 className="mt-5 font-display text-3xl font-bold">Checking access…</h1>
      <p className="mt-2 text-sm text-muted-foreground">Verifying administrator permissions.</p>
    </section></SiteLayout>;
  }

  if (!isAdmin) {
    return <SiteLayout><section className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-5 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-full border border-red-500/30 bg-red-500/10 text-red-400">
        <ShieldCheck className="h-8 w-8" />
      </div>
      <p className="mt-6 font-mono text-xs uppercase tracking-[0.22em] text-red-400">403 · Restricted area</p>
      <h1 className="mt-3 font-display text-4xl font-bold text-foreground">Access Denied</h1>
      <p className="mt-3 max-w-md text-sm leading-7 text-muted-foreground">
        This area is restricted to CodeForge administrators. You do not have permission to view the Admin Control Center.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button asChild variant="outline" className="rounded-full"><Link to="/">Back to Home</Link></Button>
        {!user && <Button asChild className="rounded-full bg-electric text-background hover:bg-accent"><Link to="/auth">Sign in</Link></Button>}
      </div>
    </section></SiteLayout>;
  }

  return pathname === "/admin" ? <SiteLayout><section className="mx-auto max-w-[1500px] px-4 pt-6 pb-20 sm:px-6 lg:px-8 lg:pt-8">
    <div className="flex flex-wrap items-center justify-between gap-4"><Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Dashboard</Link><Button size="sm" variant="outline" className="rounded-xl" onClick={() => void refreshAll()} disabled={isRefreshing} aria-busy={isRefreshing}><RefreshCw className={`mr-1.5 h-4 w-4 transition-transform ${isRefreshing ? "animate-spin" : ""}`} />{isRefreshing ? "Refreshing…" : "Refresh"}</Button></div>
    <div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><div className="text-xs uppercase tracking-[0.18em] text-electric">Private administration</div><h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">CodeForge Control Center</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">Manage content, messages, portfolio data, security, media and operational checks from one admin surface.</p></div><Button asChild variant="outline" className="rounded-xl"><Link to="/admin/diagnostics"><Activity className="mr-2 h-4 w-4 text-electric"/>Error diagnostics</Link></Button></div>
    <div className="mt-6 grid grid-cols-2 gap-2 sm:mt-7 sm:gap-3 lg:grid-cols-4 xl:grid-cols-8">{[["Posts",stats.posts,"posts"],["Published",stats.published,"posts"],["Projects",stats.projects,"projects"],["Messages",stats.messages,"messages"],["Unread",stats.unread,"messages"],["Comments",stats.comments,"comments"],["Pending",stats.pendingComments,"comments"],["Views",stats.views,"overview"]].map(([label,value,target]) => <button key={String(label)} type="button" onClick={() => setTab(target as AdminTab)} className="glass min-w-0 rounded-xl p-3 text-left transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric sm:rounded-2xl sm:p-4"><div className="text-[11px] leading-4 text-muted-foreground sm:text-xs">{label}</div><div className="mt-1 font-display text-xl font-bold gradient-text sm:text-2xl">{value}</div></button>)}</div>
    <div className="mt-7 grid items-start gap-5 lg:grid-cols-[250px_minmax(0,1fr)] xl:gap-6">
      <aside className="rounded-2xl border border-border/50 bg-background/45 p-3 shadow-sm backdrop-blur-xl lg:sticky lg:top-24">
        <button type="button" aria-expanded={mobileNavOpen} aria-controls="admin-sidebar-navigation" onClick={() => setMobileNavOpen((open) => !open)} className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-sm font-semibold text-foreground transition hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric lg:hidden">
          <span className="inline-flex items-center gap-2"><Menu className="h-4 w-4 text-electric" /> Admin navigation</span><ChevronDown className={`h-4 w-4 transition-transform ${mobileNavOpen ? "rotate-180" : ""}`} />
        </button>
        <nav id="admin-sidebar-navigation" aria-label="Admin sections" className={`${mobileNavOpen ? "mt-3 grid" : "hidden"} gap-3 sm:gap-4 lg:grid`}>
          {navGroups.map((group) => <div key={group.label} className="min-w-0">
            <h2 className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{group.label}</h2>
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-1">
              {group.items.map(([value,label,Icon]) => <button key={value} type="button" aria-current={tab === value ? "page" : undefined} onClick={() => { setTab(value); setMobileNavOpen(false); }} className={`group flex min-h-11 min-w-0 w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-xs font-medium transition-colors sm:gap-3 sm:px-3 sm:text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric ${tab === value ? "bg-electric text-background shadow-[0_5px_18px_rgba(100,255,110,0.16)]" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"}`}>
                <Icon className={`h-4 w-4 shrink-0 ${tab === value ? "text-background" : "text-muted-foreground group-hover:text-electric"}`} /><span className="min-w-0 flex-1 break-words leading-4">{label}</span>
              </button>)}
            </div>
          </div>)}
        </nav>
      </aside>
      <main className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-electric">Workspace</p><h2 className="mt-1 font-display text-xl font-bold">{navItems.find(([value]) => value === tab)?.[1] ?? "Dashboard"}</h2></div>
          <span className="hidden rounded-full border border-border/50 bg-background/40 px-3 py-1 text-[11px] text-muted-foreground sm:inline-flex">CodeForge Admin</span>
        </div>
        {tab === "overview" && <Overview stats={stats} messages={messages.data ?? []} posts={posts.data ?? []} projects={projects.data ?? []} onTab={selectTab} />}
        {tab === "messages" && <Messages messages={messages.data ?? []} refetch={messages.refetch} onActivity={recordActivity} />}
        {tab === "posts" && <Posts posts={posts.data ?? []} refetch={posts.refetch} onActivity={recordActivity} />}
        {tab === "projects" && <Projects projects={projects.data ?? []} refetch={projects.refetch} onActivity={recordActivity} />}
        {tab === "education" && <TimelineManager title="Education" table="education" items={education.data ?? []} refetch={education.refetch} onActivity={recordActivity} />}
        {tab === "experience" && <TimelineManager title="Experience" table="experience" items={experience.data ?? []} refetch={experience.refetch} onActivity={recordActivity} />}
        {tab === "settings" && <WebsiteSettings settings={settings.data ?? []} refetch={settings.refetch} onActivity={recordActivity} />}
        {tab === "media" && <MediaLibrary files={media.data ?? []} refetch={media.refetch} onActivity={recordActivity} />}
        {tab === "security" && <SecurityTab />}
        {tab === "activity" && <ActivityPanel />}
        {tab === "analytics" && <AnalyticsPanel stats={stats} />}
        {tab === "comments" && <CommentsPanel comments={comments.data ?? []} refetch={comments.refetch} onActivity={recordActivity} />}
        {tab === "engagement" && <EngagementPanel posts={posts.data ?? []} />}
        {tab === "bookmarks" && <BookmarksPanel posts={posts.data ?? []} />}
        {tab === "search" && <GlobalSearch posts={posts.data ?? []} projects={projects.data ?? []} messages={messages.data ?? []} />}
        {tab === "health" && <HealthPanel />}
        {tab === "export" && <ExportPanel posts={posts.data ?? []} projects={projects.data ?? []} messages={messages.data ?? []} />}
        {tab === "trash" && <TrashPanel messages={messages.data ?? []} refetch={messages.refetch} onActivity={recordActivity} />}
        {tab === "profile" && <ProfilePanel userId={user?.id ?? ""} />}
        {tab === "devices" && <DevicesPanel />}
      </main>
    </div>
  </section></SiteLayout> : <Outlet />;
}

function Overview({ stats, messages, posts, projects, onTab }: { stats: AdminStats; messages: ContactMessage[]; posts: Array<{ id: string; title: string; published: boolean; views: number; created_at: string }>; projects: Project[]; onTab: (tab: string) => void }) {
  return <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]"><div className="glass min-w-0 rounded-2xl p-4 sm:p-6"><div className="flex items-center justify-between gap-2"><h2 className="font-display text-lg font-bold sm:text-xl">Recent activity</h2><button type="button" className="text-xs text-electric" onClick={() => onTab("activity")}>View all →</button></div><div className="mt-4 divide-y divide-border/30">{messages.slice(0,4).map((m) => <div key={`m-${m.id}`} className="flex items-start justify-between gap-3 py-3 text-sm"><div className="min-w-0 flex-1"><div className="break-words font-medium">New contact message from {m.name}</div><div className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString()}</div></div><Mail className="h-4 w-4 text-electric" /></div>)}{posts.slice(0,4).map((p) => <div key={`p-${p.id}`} className="flex items-start justify-between gap-3 py-3 text-sm"><div className="min-w-0 flex-1"><div className="break-words font-medium">{p.published ? "Published" : "Drafted"}: {p.title}</div><div className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()} · {p.views} views</div></div><FileText className="h-4 w-4 text-electric" /></div>)}{projects.slice(0,2).map((p) => <div key={`pr-${p.id}`} className="flex items-start justify-between gap-3 py-3 text-sm"><div className="min-w-0 flex-1"><div className="break-words font-medium">Project: {p.title}</div><div className="text-xs text-muted-foreground">Order {p.order_index}</div></div><Briefcase className="h-4 w-4 text-electric" /></div>)}{messages.length + posts.length + projects.length === 0 && <div className="py-8 text-center text-sm text-muted-foreground">No activity yet.</div>}</div></div><div className="space-y-6"><div className="glass min-w-0 rounded-2xl p-4 sm:p-6"><h2 className="font-display text-lg font-bold sm:text-xl">Quick actions</h2><div className="mt-4 grid gap-2"><QuickAction label="Manage posts" icon={FileText} onClick={() => onTab("posts")} /><QuickAction label="Manage projects" icon={Briefcase} onClick={() => onTab("projects")} /><QuickAction label="Open messages" icon={Mail} onClick={() => onTab("messages")} /><QuickAction label="Review comments" icon={MessageCircle} onClick={() => onTab("comments")} /></div></div><OperationalStatus stats={stats} /></div></div>;
}
function QuickAction({ label, icon: Icon, onClick }: { label: string; icon: typeof FileText; onClick: () => void }) { return <Button type="button" variant="outline" className="justify-start rounded-xl" onClick={onClick}><Icon className="mr-2 h-4 w-4" />{label}</Button>; }
type OperationalState = "checking" | "healthy" | "warning" | "error";

function OperationalStatus({ stats }: { stats: AdminStats }) {
  const [states, setStates] = useState<Record<string, { state: OperationalState; label: string }>>({
    admin: { state: "checking", label: "Checking…" },
    mfa: { state: "checking", label: "Checking…" },
    supabase: { state: "checking", label: "Checking…" },
    analytics: { state: "checking", label: "Checking…" },
  });

  const check = async () => {
    setStates({
      admin: { state: "checking", label: "Checking…" },
      mfa: { state: "checking", label: "Checking…" },
      supabase: { state: "checking", label: "Checking…" },
      analytics: { state: "checking", label: "Checking…" },
    });

    const { data: userData, error: userError } = await supabase.auth.getUser();
    const currentUser = userData.user;

    let adminHealthy = false;
    if (currentUser && !userError) {
      const { data: roles, error: rolesError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", currentUser.id);
      adminHealthy = !rolesError && (roles ?? []).some((role) => role.role === "admin");
    }

    const { data: aalData, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const mfaHealthy = !aalError && aalData.currentLevel === "aal2";

    const { error: databaseError } = await supabase.from("profiles").select("id", { count: "exact", head: true });
    const supabaseHealthy = !databaseError;

    const analyticsLoaded =
      typeof window !== "undefined" &&
      typeof (window as Window & { va?: unknown }).va === "function";

    setStates({
      admin: {
        state: adminHealthy ? "healthy" : "error",
        label: adminHealthy ? "Verified" : "Not verified",
      },
      mfa: {
        state: mfaHealthy ? "healthy" : "warning",
        label: mfaHealthy ? "AAL2 verified" : "Not AAL2",
      },
      supabase: {
        state: supabaseHealthy ? "healthy" : "error",
        label: supabaseHealthy ? "Connected" : "Connection error",
      },
      analytics: {
        state: analyticsLoaded ? "healthy" : "warning",
        label: analyticsLoaded ? "Loaded" : "Not detected",
      },
    });
  };

  useEffect(() => {
    void check();
  }, []);

  const statusClass = (state: OperationalState) =>
    state === "healthy"
      ? "text-emerald-400"
      : state === "checking"
        ? "text-muted-foreground"
        : "text-amber-400";

  const statusIcon = (state: OperationalState) =>
    state === "healthy" ? <Check className="h-3.5 w-3.5" /> : null;

  return <div className="glass min-w-0 rounded-2xl p-4 sm:p-6">
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-display text-xl font-bold">Operational status</h2>
      <Button size="sm" variant="outline" className="rounded-lg" onClick={() => void check()}>
        <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
        Check
      </Button>
    </div>
    <div className="mt-4 space-y-3 text-sm">
      {[
        ["Admin authorization", states.admin],
        ["MFA security", states.mfa],
        ["Supabase connection", states.supabase],
        ["Vercel Analytics", states.analytics],
      ].map(([label, status]) => {
        const item = status as { state: OperationalState; label: string };
        return <div key={String(label)} className="flex items-center justify-between gap-3">
          <span>{String(label)}</span>
          <span className={`inline-flex items-center gap-1 text-xs ${statusClass(item.state)}`}>
            {statusIcon(item.state)}
            {item.label}
          </span>
        </div>;
      })}
    </div>
    <div className="mt-4 grid grid-cols-2 gap-3 text-center">
      <Metric label="Unread" value={stats.unread} />
      <Metric label="Pending comments" value={stats.pendingComments} />
    </div>
  </div>;
}

function Messages({ messages, refetch, onActivity }: { messages: ContactMessage[]; refetch: () => Promise<unknown>; onActivity: (a: string, r: string, id?: string) => Promise<void>; }) {
  const [expanded, setExpanded] = useState<string | null>(null); const [filter, setFilter] = useState("all"); const visible = messages.filter((m) => filter === "all" || m.status === filter);
  const markRead = async (m: ContactMessage) => { if (m.status !== "unread") return; const { error } = await supabase.from("contact_messages").update({ status: "read" }).eq("id", m.id); if (error) return toast.error(error.message); await onActivity("read", "contact_message", m.id); await refetch(); };
  const archive = async (id: string) => { const { error } = await supabase.from("contact_messages").update({ status: "archived" }).eq("id", id); if (error) return toast.error(error.message); await onActivity("archive", "contact_message", id); toast.success("Message archived"); await refetch(); };
  const remove = async (m: ContactMessage) => { if (!window.confirm("Delete this message and its attachments? This cannot be undone.")) return; if (m.contact_attachments.length) await supabase.storage.from("contact-attachments").remove(m.contact_attachments.map((a) => a.storage_path)); const { error } = await supabase.from("contact_messages").delete().eq("id", m.id); if (error) return toast.error(error.message); await onActivity("delete", "contact_message", m.id); toast.success("Message deleted"); await refetch(); };
  const download = async (a: ContactAttachment) => { const { data, error } = await supabase.storage.from("contact-attachments").createSignedUrl(a.storage_path, 60); if (error || !data?.signedUrl) return toast.error("Could not create download link"); window.open(data.signedUrl, "_blank", "noopener,noreferrer"); };
  return <Panel title="Contact inbox" description="Private contact messages, attachments and response actions."><div className="mb-4 flex flex-wrap gap-2">{["all","unread","read","archived"].map((v) => <Button key={v} size="sm" variant={filter === v ? "default" : "outline"} className="rounded-lg capitalize" onClick={() => setFilter(v)}>{v}</Button>)}</div><div className="divide-y divide-border/30">{visible.map((m) => <div key={m.id} className="py-4"><button type="button" onClick={() => { setExpanded(expanded === m.id ? null : m.id); void markRead(m); }} className="flex w-full min-w-0 items-start justify-between gap-3 text-left"><div className="flex min-w-0 gap-3"><Mail className={`mt-0.5 h-4 w-4 shrink-0 ${m.status === "unread" ? "text-electric" : "text-muted-foreground"}`} /><div className="min-w-0 flex-1"><div className="break-words font-medium">{m.subject || "(no subject)"} <span className="font-normal text-muted-foreground">— {m.name}</span></div><div className="mt-1 break-words text-xs leading-5 text-muted-foreground">{m.email} · {new Date(m.created_at).toLocaleString()} · {m.status}</div></div></div><ChevronDown className={`h-4 w-4 transition ${expanded === m.id ? "rotate-180" : ""}`} /></button>{expanded === m.id && <div className="mt-3 rounded-xl border border-border/30 p-4"><p className="whitespace-pre-wrap text-sm">{m.message}</p>{m.contact_attachments.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{m.contact_attachments.map((a) => <Button key={a.id} size="sm" variant="outline" className="rounded-lg" onClick={() => void download(a)}><Paperclip className="mr-1.5 h-3.5 w-3.5" />{a.file_name}</Button>)}</div>}<div className="mt-4 flex flex-wrap gap-2"><Button asChild size="sm" variant="outline" className="rounded-lg"><a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || "your message"}`)}`}><Reply className="mr-1.5 h-3.5 w-3.5" />Reply</a></Button>{m.status !== "archived" && <Button size="sm" variant="outline" className="rounded-lg" onClick={() => void archive(m.id)}><Archive className="mr-1.5 h-3.5 w-3.5" />Archive</Button>}<Button size="sm" variant="outline" className="rounded-lg text-destructive" onClick={() => void remove(m)}><Trash className="mr-1.5 h-3.5 w-3.5" />Delete</Button></div></div>}</div>)}{visible.length === 0 && <Empty label="No messages in this filter." />}</div></Panel>;
}

function Posts({ posts, refetch, onActivity }: { posts: Array<PostDraft & { id: string; created_at: string; views: number }>; refetch: () => Promise<unknown>; onActivity: (a: string, r: string, id?: string) => Promise<void>; }) {
  const [editing, setEditing] = useState<PostDraft | undefined>(); const [creating, setCreating] = useState(false); const typedPosts = posts;
  const remove = async (id: string) => { if (!window.confirm("Delete this post? This cannot be undone.")) return; const { error } = await supabase.from("posts").delete().eq("id", id); if (error) return toast.error(error.message); await onActivity("delete", "post", id); toast.success("Post deleted"); await refetch(); };
  if (creating || editing) return <Panel title={editing ? "Edit blog post" : "New blog post"} description="Create and manage published content."><PostEditor existing={editing} onSaved={(id, action) => { void onActivity(action, "post", id); setCreating(false); setEditing(undefined); void refetch(); }} /><Button variant="outline" className="mt-3 rounded-xl" onClick={() => { setCreating(false); setEditing(undefined); }}>Cancel</Button></Panel>;
  return <Panel title="Blog management" description="Draft, publish, feature and remove articles."><div className="mb-5 flex justify-end"><Button className="rounded-xl bg-gradient-to-r from-violet to-electric text-white" onClick={() => setCreating(true)}><Plus className="mr-1.5 h-4 w-4" />New post</Button></div><div className="divide-y divide-border/30">{typedPosts.map((p) => <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0 flex-1"><div className="break-words font-medium">{p.title}</div><div className="text-xs text-muted-foreground">{p.published ? "Published" : "Draft"} · {p.views} views · {new Date(p.created_at).toLocaleDateString()}</div></div><div className="flex gap-2">{p.published && <Button asChild size="sm" variant="outline" className="rounded-lg"><Link to="/blogs/$slug" params={{ slug: p.slug }}>View</Link></Button>}<Button size="sm" variant="outline" className="rounded-lg" onClick={() => setEditing(p)}><Pencil className="h-3.5 w-3.5" /></Button><Button size="sm" variant="outline" className="rounded-lg text-destructive" onClick={() => void remove(p.id)}><Trash className="h-3.5 w-3.5" /></Button></div></div>)}{typedPosts.length === 0 && <Empty label="No posts yet." />}</div></Panel>;
}

function Projects({ projects, refetch, onActivity }: { projects: Project[]; refetch: () => Promise<unknown>; onActivity: (a: string, r: string, id?: string) => Promise<void>; }) {
  const empty: Project = { id: "", title: "", slug: "", description: "", long_description: "", image_url: "", tags: [], category: "", github_url: "", live_url: "", featured: false, order_index: 0, created_at: "" }; const [draft, setDraft] = useState<Project | null>(null); const [tagText, setTagText] = useState("");
  const save = async () => { if (!draft?.title.trim() || !draft.slug.trim() || !draft.description.trim()) return toast.error("Title, slug and description are required"); const payload = { title: draft.title.trim(), slug: draft.slug.trim(), description: draft.description.trim(), long_description: draft.long_description || null, image_url: draft.image_url || null, tags: tagText.split(",").map((x) => x.trim()).filter(Boolean), category: draft.category || null, github_url: draft.github_url || null, live_url: draft.live_url || null, featured: draft.featured, order_index: Number(draft.order_index) || 0 }; const result = draft.id ? await supabase.from("projects").update(payload).eq("id", draft.id) : await supabase.from("projects").insert(payload); if (result.error) return toast.error(result.error.message); await onActivity(draft.id ? "update" : "create", "project", draft.id || undefined); toast.success(draft.id ? "Project updated" : "Project created"); setDraft(null); await refetch(); };
  const remove = async (id: string) => { if (!window.confirm("Delete this project?")) return; const { error } = await supabase.from("projects").delete().eq("id", id); if (error) return toast.error(error.message); await onActivity("delete", "project", id); toast.success("Project deleted"); await refetch(); };
  return <Panel title="Project management" description="Control portfolio projects, links, tags, order and featured status.">{draft ? <div className="grid gap-4 md:grid-cols-2">{[["title","Title"],["slug","Slug"],["category","Category"],["image_url","Image URL"],["github_url","GitHub URL"],["live_url","Live URL"]].map(([name,label]) => <Field key={name} label={label}><Input value={String(draft[name as keyof Project] ?? "")} onChange={(e) => setDraft({ ...draft, [name]: e.target.value })} className="rounded-xl" /></Field>)}<Field label="Order"><Input type="number" value={draft.order_index} onChange={(e) => setDraft({ ...draft, order_index: Number(e.target.value) })} className="rounded-xl" /></Field><Field label="Tags (comma-separated)"><Input value={tagText} onChange={(e) => setTagText(e.target.value)} className="rounded-xl" /></Field><div className="md:col-span-2"><Field label="Description"><Textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={3} className="rounded-xl" /></Field></div><div className="md:col-span-2"><Field label="Long description"><Textarea value={draft.long_description ?? ""} onChange={(e) => setDraft({ ...draft, long_description: e.target.value })} rows={6} className="rounded-xl" /></Field></div><div className="md:col-span-2 flex gap-2"><Button className="rounded-xl" onClick={() => void save()}><Check className="mr-1.5 h-4 w-4" />Save</Button><Button variant="outline" className="rounded-xl" onClick={() => setDraft(null)}>Cancel</Button></div></div> : <><div className="mb-5 flex justify-end"><Button className="rounded-xl" onClick={() => { setDraft({ ...empty }); setTagText(""); }}><Plus className="mr-1.5 h-4 w-4" />New project</Button></div><div className="grid gap-4 lg:grid-cols-2">{projects.map((p) => <div key={p.id} className="glass rounded-2xl p-5"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{p.title}</h3><div className="mt-1 text-xs text-muted-foreground">/{p.slug} · order {p.order_index}{p.featured ? " · Featured" : ""}</div></div><FolderOpen className="h-4 w-4 text-electric" /></div><p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{p.description}</p><div className="mt-4 flex gap-2"><Button size="sm" variant="outline" className="rounded-lg" onClick={() => { setDraft(p); setTagText(p.tags.join(", ")); }}><Pencil className="mr-1.5 h-3.5 w-3.5" />Edit</Button><Button size="sm" variant="outline" className="rounded-lg text-destructive" onClick={() => void remove(p.id)}><Trash className="h-3.5 w-3.5" />Delete</Button></div></div>)}</div></>}</Panel>;
}

function TimelineManager({ title, table, items, refetch, onActivity }: { title: string; table: "education" | "experience"; items: TimelineItem[]; refetch: () => Promise<unknown>; onActivity: (a: string, r: string, id?: string) => Promise<void>; }) {
  const empty: TimelineItem = { id: "", year: "", title: "", org: "", description: "", order_index: 0 }; const [draft, setDraft] = useState<TimelineItem | null>(null);
  const save = async () => { if (!draft?.year.trim() || !draft.title.trim() || !draft.org.trim() || !draft.description.trim()) return toast.error("All fields are required"); const payload = { year: draft.year.trim(), title: draft.title.trim(), org: draft.org.trim(), description: draft.description.trim(), order_index: Number(draft.order_index) || 0 }; const result = draft.id ? await supabase.from(table).update(payload).eq("id", draft.id) : await supabase.from(table).insert(payload); if (result.error) return toast.error(result.error.message); await onActivity(draft.id ? "update" : "create", table, draft.id || undefined); toast.success(draft.id ? `${title} updated` : `${title} added`); setDraft(null); await refetch(); };
  const remove = async (id: string) => { if (!window.confirm(`Delete this ${title.toLowerCase()} entry?`)) return; const { error } = await supabase.from(table).delete().eq("id", id); if (error) return toast.error(error.message); await onActivity("delete", table, id); toast.success("Entry deleted"); await refetch(); };
  return <Panel title={`${title} management`} description={`Manage the ${title.toLowerCase()} timeline shown on the portfolio.`}>{draft ? <div className="grid gap-4 md:grid-cols-2"><Field label="Year"><Input value={draft.year} onChange={(e) => setDraft({ ...draft, year: e.target.value })} className="rounded-xl" /></Field><Field label="Title"><Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="rounded-xl" /></Field><Field label="Organization"><Input value={draft.org} onChange={(e) => setDraft({ ...draft, org: e.target.value })} className="rounded-xl" /></Field><Field label="Order"><Input type="number" value={draft.order_index ?? 0} onChange={(e) => setDraft({ ...draft, order_index: Number(e.target.value) })} className="rounded-xl" /></Field><div className="md:col-span-2"><Field label="Description"><Textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={5} className="rounded-xl" /></Field></div><div className="flex gap-2 md:col-span-2"><Button onClick={() => void save()} className="rounded-xl">Save</Button><Button variant="outline" onClick={() => setDraft(null)} className="rounded-xl">Cancel</Button></div></div> : <><div className="mb-5 flex justify-end"><Button className="rounded-xl" onClick={() => setDraft({ ...empty })}><Plus className="mr-1.5 h-4 w-4" />Add entry</Button></div><div className="divide-y divide-border/30">{items.map((item) => <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-4"><div><div className="text-xs text-electric">{item.year}</div><div className="mt-1 font-semibold">{item.title}</div><div className="text-sm text-muted-foreground">{item.org}</div><p className="mt-1 max-w-3xl text-sm text-muted-foreground">{item.description}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" className="rounded-lg" onClick={() => setDraft(item)}><Pencil className="h-3.5 w-3.5" /></Button><Button size="sm" variant="outline" className="rounded-lg text-destructive" onClick={() => void remove(item.id)}><Trash className="h-3.5 w-3.5" /></Button></div></div>)}{items.length === 0 && <Empty label={`No ${title.toLowerCase()} entries yet.`} />}</div></>}</Panel>;
}

function WebsiteSettings({ settings, refetch, onActivity }: { settings: Array<{ key: string; value: string | null }>; refetch: () => Promise<unknown>; onActivity: (a: string, r: string, id?: string) => Promise<void>; }) {
  const [key, setKey] = useState(""); const [value, setValue] = useState(""); const [editingKey, setEditingKey] = useState<string | null>(null);
  const save = async () => { if (!key.trim()) return toast.error("Setting key is required"); const result = editingKey ? await supabase.from("site_settings").update({ value }).eq("key", editingKey) : await supabase.from("site_settings").upsert({ key: key.trim(), value }); if (result.error) return toast.error(result.error.message); await onActivity(editingKey ? "update" : "create", "site_setting", key); toast.success("Setting saved"); setKey(""); setValue(""); setEditingKey(null); await refetch(); };
  const remove = async (settingKey: string) => { if (!window.confirm(`Delete setting '${settingKey}'?`)) return; const { error } = await supabase.from("site_settings").delete().eq("key", settingKey); if (error) return toast.error(error.message); await onActivity("delete", "site_setting", settingKey); toast.success("Setting deleted"); await refetch(); };
  const maintenanceEnabled = settings.find((setting) => setting.key === "site.maintenance_mode")?.value === "true";
  const toggleMaintenance = async () => {
    const nextEnabled = !maintenanceEnabled;
    if (nextEnabled && !window.confirm("Turn on Maintenance Mode? Visitors will see the maintenance notice until you turn it off.")) return;
    const { error } = await supabase.from("site_settings").upsert({ key: "site.maintenance_mode", value: String(nextEnabled) });
    if (error) return toast.error(error.message);
    await onActivity("update", "site_setting", "site.maintenance_mode");
    toast.success(nextEnabled ? "Maintenance Mode is on" : "Maintenance Mode is off");
    await refetch();
  };
  return <div className="space-y-6"><Panel title="Maintenance Mode" description="Temporarily show a maintenance notice to visitors while you work on CodeForge."><div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/30 p-4"><div><div className="font-display text-sm font-semibold tracking-tight text-foreground">Status: <span className={maintenanceEnabled ? "text-amber-400" : "text-emerald-400"}>{maintenanceEnabled ? "On" : "Off"}</span></div><p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">When on, public pages show a maintenance notice. Admin, sign-in, and MFA pages remain available so you can turn it off.</p></div><Button variant={maintenanceEnabled ? "destructive" : "default"} className="rounded-xl" onClick={() => void toggleMaintenance()}>{maintenanceEnabled ? "Turn off Maintenance Mode" : "Turn on Maintenance Mode"}</Button></div></Panel><Panel title="Website settings" description="Manage key/value settings used by CodeForge without changing application code."><div className="grid gap-4 rounded-2xl border border-border/30 bg-background/20 p-4 md:grid-cols-[1fr_2fr_auto]"><Field label="Key"><Input value={key} onChange={(e) => setKey(e.target.value)} placeholder="homepage.hero_title" disabled={Boolean(editingKey)} className="rounded-xl disabled:cursor-not-allowed disabled:bg-muted/50 disabled:text-muted-foreground disabled:opacity-100" /></Field><Field label="Value"><Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Setting value" className="rounded-xl" /></Field><div className="flex items-end gap-2"><Button onClick={() => void save()} className="rounded-xl">{editingKey ? "Update" : "Save"}</Button>{editingKey && <Button variant="outline" onClick={() => { setEditingKey(null); setKey(""); setValue(""); }} className="rounded-xl"><X className="h-4 w-4" /></Button>}</div></div><div className="mt-6 divide-y divide-border/30">{settings.map((s) => <div key={s.key} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0 flex-1"><div className="font-display break-all text-sm font-semibold tracking-tight text-foreground">{s.key}</div><div className="mt-1 max-w-3xl break-words text-sm leading-6 text-muted-foreground">{formatSettingPreview(s.value)}</div></div><div className="flex shrink-0 gap-2"><Button size="sm" variant="outline" className="rounded-lg" aria-label={`Edit setting ${s.key}`} onClick={() => { setEditingKey(s.key); setKey(s.key); setValue(s.value || ""); }}><Pencil className="h-3.5 w-3.5" /></Button><Button size="sm" variant="outline" className="rounded-lg text-destructive" aria-label={`Delete setting ${s.key}`} onClick={() => void remove(s.key)}><Trash className="h-3.5 w-3.5" /></Button></div></div>)}{settings.length === 0 && <Empty label="No site settings yet." />}</div></Panel></div>;
}

function MediaLibrary({ files, refetch, onActivity }: { files: MediaFile[]; refetch: () => Promise<unknown>; onActivity: (a: string, r: string, id?: string) => Promise<void>; }) {
  const [busy, setBusy] = useState(false);
  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; event.target.value = ""; if (!file) return; if (file.size > 10 * 1024 * 1024) return toast.error("Maximum file size is 10 MB"); if (!file.type.startsWith("image/")) return toast.error("Only image files are allowed"); setBusy(true); const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-"); const path = `${crypto.randomUUID()}-${safeName}`; const { error } = await supabase.storage.from("site-media").upload(path, file, { contentType: file.type, upsert: false }); setBusy(false); if (error) return toast.error(error.message); await onActivity("upload", "media", path); toast.success("Media uploaded"); await refetch(); };
  const remove = async (name: string) => { if (!window.confirm("Delete this media file?")) return; const { error } = await supabase.storage.from("site-media").remove([name]); if (error) return toast.error(error.message); await onActivity("delete", "media", name); toast.success("Media deleted"); await refetch(); };
  const urlFor = (name: string) => `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/site-media/${encodeURIComponent(name)}`;
  return <Panel title="Media library" description="Admin-managed public website images. Contact attachments remain in their separate private bucket."><div className="mb-6 flex items-center justify-between gap-3"><label className="inline-flex cursor-pointer items-center rounded-xl bg-gradient-to-r from-violet to-electric px-4 py-2 text-sm font-medium text-white"><Upload className="mr-2 h-4 w-4" />{busy ? "Uploading…" : "Upload image"}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml" className="hidden" disabled={busy} onChange={(e) => void upload(e)} /></label><span className="text-xs text-muted-foreground">10 MB max · images only</span></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{files.map((file) => <div key={file.id || file.name} className="overflow-hidden rounded-2xl border border-border/30 bg-background/30"><img src={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/site-media/${encodeURIComponent(file.name)}`} alt={file.name} className="aspect-video w-full object-cover" loading="lazy" /><div className="p-3"><div className="truncate text-sm font-medium">{file.name}</div><div className="mt-2 flex items-center justify-between gap-2"><a href={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/site-media/${encodeURIComponent(file.name)}`} target="_blank" rel="noreferrer" className="text-xs text-electric">Open</a><Button size="sm" variant="outline" className="h-7 rounded-lg text-destructive" onClick={() => void remove(file.name)}><Trash className="h-3 w-3" /></Button></div></div></div>)}{files.length === 0 && <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4"><Empty label="No media uploaded yet." /></div>}</div></Panel>;
}

function ActivityPanel() {
  const audit = useQuery({
    queryKey: ["admin-audit"],
    queryFn: () => getAdminAuditEntries(100),
    refetchInterval: 15000,
  });
  const events = audit.data ?? [];
  return <Panel title="Audit / activity" description="Durable administrator actions recorded in the protected audit log.">
    <div className="mb-4 flex justify-end"><Button size="sm" variant="outline" className="rounded-lg" onClick={() => void audit.refetch()} disabled={audit.isFetching}><RefreshCw className={audit.isFetching ? "mr-1.5 h-3.5 w-3.5 animate-spin" : "mr-1.5 h-3.5 w-3.5"} />Refresh</Button></div>
    {audit.isLoading ? <div className="py-10 text-center text-sm text-muted-foreground">Loading audit log…</div> : audit.isError ? <div className="py-10 text-center text-sm text-destructive">Unable to load the audit log.</div> : <div className="divide-y divide-border/30">{events.map((e) => <div key={e.id} className="flex items-center justify-between gap-4 py-3 text-sm"><div><div className="font-medium">{e.action} · {e.resource}</div><div className="text-xs text-muted-foreground">{e.resource_id ?? "—"} · {new Date(e.created_at).toLocaleString()}</div></div><Activity className="h-4 w-4 text-electric" /></div>)}{events.length === 0 && <Empty label="No audit events yet." />}</div>}
  </Panel>;
}

function AnalyticsPanel({ stats }: { stats: AdminStats }) { return <Panel title="Analytics" description="CodeForge uses Vercel Analytics for traffic measurement. This panel shows application engagement metrics available directly from Supabase."><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Post views" value={stats.views} /><Metric label="Published posts" value={stats.published} /><Metric label="Projects" value={stats.projects} /><Metric label="Comments" value={stats.comments} /></div><div className="mt-6 rounded-2xl border border-border/30 p-5"><div className="font-medium">Traffic analytics</div><p className="mt-1 text-sm text-muted-foreground">Detailed visitor, referrer and device analytics are provided by Vercel Analytics rather than duplicated in the application database.</p><a href="https://vercel.com/codeforgedev/codeforgedev/analytics" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center text-sm text-electric">Open Vercel Analytics <ExternalLink className="ml-1 h-3.5 w-3.5" /></a></div></Panel>; }
function Metric({ label, value }: { label: string; value: number }) { return <div className="glass rounded-2xl p-5"><div className="text-xs text-muted-foreground">{label}</div><div className="mt-1 font-display text-3xl font-bold gradient-text">{value}</div></div>; }
function CommentsPanel({ comments, refetch, onActivity }: { comments: Array<{ id: string; name: string; email: string; content: string; approved: boolean; created_at: string }>; refetch: () => Promise<unknown>; onActivity: (a: string, r: string, id?: string) => Promise<void> }) {
  const update = async (id: string, approved: boolean) => {
    const { error } = await supabase.from("guest_comments").update({ approved }).eq("id", id);
    if (error) return toast.error(error.message);
    await onActivity(approved ? "approve" : "hide", "guest_comment", id);
    toast.success(approved ? "Comment approved" : "Comment hidden");
    await refetch();
  };
  const remove = async (id: string) => {
    if (!window.confirm("Delete this comment?")) return;
    const { error } = await supabase.from("guest_comments").delete().eq("id", id);
    if (error) return toast.error(error.message);
    await onActivity("delete", "guest_comment", id);
    toast.success("Comment deleted");
    await refetch();
  };
  return <Panel title="Comment moderation" description="Approve, hide or delete public guest comments."><div className="divide-y divide-border/30">{comments.map((c) => <div key={c.id} className="py-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="font-medium">{c.name} <span className="font-normal text-muted-foreground">· {c.email}</span></div><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{c.content}</p><div className="mt-2 text-xs text-muted-foreground">{new Date(c.created_at).toLocaleString()} · {c.approved ? "Approved" : "Pending"}</div></div><div className="flex gap-2">{!c.approved && <Button size="sm" className="rounded-lg" onClick={() => void update(c.id,true)}><Check className="mr-1.5 h-3.5 w-3.5" />Approve</Button>}{c.approved && <Button size="sm" variant="outline" className="rounded-lg" onClick={() => void update(c.id,false)}>Hide</Button>}<Button size="sm" variant="outline" className="rounded-lg text-destructive" onClick={() => void remove(c.id)}><Trash className="h-3.5 w-3.5" /></Button></div></div></div>)}{comments.length === 0 && <Empty label="No comments." />}</div></Panel>;
}

function EngagementPanel({ posts }: { posts: Array<{ id: string; title: string; views: number }> }) { const [counts,setCounts]=useState<Record<string,number>>({}); useEffect(() => { let alive=true; void Promise.all(posts.map(async(p)=>{const {data}=await supabase.rpc("get_post_like_count",{_post_id:p.id}); return [p.id,data ?? 0] as const;})).then((pairs)=>{if(alive)setCounts(Object.fromEntries(pairs));}); return()=>{alive=false;}; },[posts]); return <Panel title="Engagement" description="Post-level views and like totals, using the existing Supabase aggregate function for likes."><div className="overflow-x-auto"><table className="min-w-full text-sm"><thead><tr className="border-b border-border/40 text-left text-xs uppercase tracking-wide text-muted-foreground"><th className="px-3 py-3">Post</th><th className="px-3 py-3">Views</th><th className="px-3 py-3">Likes</th></tr></thead><tbody>{posts.map((p)=><tr key={p.id} className="border-b border-border/20"><td className="px-3 py-3 font-medium">{p.title}</td><td className="px-3 py-3">{p.views}</td><td className="px-3 py-3">{counts[p.id] ?? "…"}</td></tr>)}</tbody></table>{posts.length===0&&<Empty label="No posts."/>}</div></Panel>; }
function BookmarksPanel({ posts }: { posts: Array<{ id: string; title: string; slug: string }> }) { return <Panel title="Bookmarks" description="Bookmark records are intentionally user-private under RLS. This view preserves that privacy instead of exposing other users' private bookmarks."><p className="text-sm text-muted-foreground">Use the normal Dashboard → Bookmarks view to manage the signed-in account's bookmarks.</p><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{posts.slice(0,6).map((p)=><Link key={p.id} to="/blogs/$slug" params={{slug:p.slug}} className="glass rounded-xl p-4"><div className="font-medium">{p.title}</div><div className="mt-1 text-xs text-electric">Open article →</div></Link>)}</div></Panel>; }
function GlobalSearch({ posts, projects, messages }: { posts: Array<{ id: string; title: string; slug: string; content: string }>; projects: Project[]; messages: ContactMessage[] }) { const [query,setQuery]=useState(""); const q=query.trim().toLowerCase(); const results=q?[...posts.filter((p)=>`${p.title} ${p.content}`.toLowerCase().includes(q)).map((p)=>({type:"Post" as const,title:p.title,slug:p.slug})),...projects.filter((p)=>`${p.title} ${p.description} ${p.tags.join(" ")}`.toLowerCase().includes(q)).map((p)=>({type:"Project" as const,title:p.title})),...messages.filter((m)=>`${m.name} ${m.email} ${m.subject??""} ${m.message}`.toLowerCase().includes(q)).map((m)=>({type:"Message" as const,title:`${m.subject||"No subject"} — ${m.name}`}))]:[]; return <Panel title="Global search" description="Search posts, projects and contact messages visible to the administrator."><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"/><Input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search CodeForge…" className="rounded-xl pl-9"/></div><div className="mt-5 divide-y divide-border/30">{results.map((r,i)=><div key={`${r.type}-${i}`} className="py-3"><div className="text-xs text-electric">{r.type}</div>{r.type==="Post"?<Link to="/blogs/$slug" params={{slug:r.slug}} className="font-medium hover:text-electric">{r.title}</Link>:<div className="font-medium">{r.title}</div>}</div>)}{q&&results.length===0&&<Empty label="No results."/>}{!q&&<div className="py-8 text-center text-sm text-muted-foreground">Start typing to search.</div>}</div></Panel>; }
function HealthPanel() { const [status,setStatus]=useState<Record<string,string>>({}); const check=async()=>{setStatus({}); const started=Date.now(); const checks=await Promise.all([supabase.from("profiles").select("id",{count:"exact",head:true}),supabase.from("posts").select("id",{count:"exact",head:true}),supabase.storage.from("site-media").list("",{limit:1})]); setStatus({Database:checks[0].error?"Error":"Healthy",Posts:checks[1].error?"Error":"Healthy",Storage:checks[2].error?"Check migration":"Healthy",Latency:`${Date.now()-started} ms`});}; useEffect(()=>{void check();},[]); return <Panel title="System health" description="Read-only production checks. No secrets or service-role credentials are exposed."><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Object.entries(status).map(([k,v])=><div key={k} className="glass rounded-2xl p-5"><div className="text-xs text-muted-foreground">{k}</div><div className={`mt-1 font-semibold ${v==="Healthy"?"text-emerald-400":"text-amber-400"}`}>{v}</div></div>)}</div><Button variant="outline" className="mt-5 rounded-xl" onClick={()=>void check()}><RefreshCw className="mr-1.5 h-4 w-4"/>Run checks</Button></Panel>; }
function ExportPanel({ posts, projects, messages }: { posts: Array<Record<string,unknown>>; projects: Project[]; messages: ContactMessage[] }) { const downloadCsv=(name:string,rows:Array<Record<string,unknown>>)=>{if(!rows.length)return toast.error("Nothing to export");const keys=Array.from(new Set(rows.flatMap((r)=>Object.keys(r))));const esc=(value:unknown)=>`"${String(value??"").replaceAll('"','""')}"`;const csv=[keys.join(","),...rows.map((r)=>keys.map((k)=>esc(r[k])).join(","))].join("\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}; return <Panel title="Export" description="Download administrator-visible content as CSV files. Exports are generated locally in the browser."><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><Button variant="outline" className="h-auto justify-start rounded-xl p-4" onClick={()=>downloadCsv("codeforge-posts.csv",posts)}><FileText className="mr-3 h-5 w-5 text-electric"/><span><strong className="block">Posts</strong><span className="text-xs text-muted-foreground">{posts.length} records</span></span></Button><Button variant="outline" className="h-auto justify-start rounded-xl p-4" onClick={()=>downloadCsv("codeforge-projects.csv",projects)}><Briefcase className="mr-3 h-5 w-5 text-electric"/><span><strong className="block">Projects</strong><span className="text-xs text-muted-foreground">{projects.length} records</span></span></Button><Button variant="outline" className="h-auto justify-start rounded-xl p-4" onClick={()=>downloadCsv("codeforge-messages.csv",messages.map((m)=>({id:m.id,name:m.name,email:m.email,subject:m.subject,message:m.message,status:m.status,created_at:m.created_at})))}><Mail className="mr-3 h-5 w-5 text-electric"/><span><strong className="block">Messages</strong><span className="text-xs text-muted-foreground">{messages.length} records</span></span></Button></div></Panel>; }
function TrashPanel({ messages, refetch, onActivity }: { messages: ContactMessage[]; refetch: () => Promise<unknown>; onActivity: (a: string, r: string, id?: string) => Promise<void> }) {
  const archived=messages.filter((m)=>m.status==="archived");
  const restore=async(id:string)=>{
    const{error}=await supabase.from("contact_messages").update({status:"read"}).eq("id",id);
    if(error)return toast.error(error.message);
    await onActivity("restore","contact_message",id);
    toast.success("Message restored");
    await refetch();
  };
  return <Panel title="Trash / recovery" description="Recover archived contact messages. Hard-deleted records are intentionally not recoverable."><div className="divide-y divide-border/30">{archived.map((m)=><div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><div className="font-medium">{m.subject||"No subject"}</div><div className="text-xs text-muted-foreground">{m.name} · {new Date(m.created_at).toLocaleString()}</div></div><Button size="sm" variant="outline" className="rounded-lg" onClick={()=>void restore(m.id)}>Restore</Button></div>)}{archived.length===0&&<Empty label="Trash is empty."/>}</div></Panel>;
}

function ProfilePanel({ userId }: { userId: string }) { const profile=useQuery({queryKey:["admin-profile",userId],enabled:!!userId,queryFn:async()=>{const{data,error}=await supabase.from("profiles").select("*").eq("id",userId).single();if(error)throw error;return data;}});if(profile.isLoading)return <Panel title="Admin profile" description="Account information"><div className="text-sm text-muted-foreground">Loading…</div></Panel>;return <Panel title="Admin profile" description="Your public profile and account identity. Password and MFA controls remain in Security."><div className="grid gap-4 md:grid-cols-2">{[["Display name",profile.data?.display_name],["Username",profile.data?.username],["Email","Managed by Supabase Auth"],["GitHub",profile.data?.github_url],["LinkedIn",profile.data?.linkedin_url],["Website",profile.data?.website_url]].map(([label,value])=><div key={String(label)} className="glass rounded-xl p-4"><div className="text-xs text-muted-foreground">{label}</div><div className="mt-1 break-all text-sm font-medium">{value||"—"}</div></div>)}</div></Panel>; }
function Panel({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) { return <div className="glass min-w-0 rounded-2xl p-4 sm:p-6"><div className="mb-6"><h2 className="font-display text-xl font-bold">{title}</h2>{description&&<p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>{children}</div>; }
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <div><Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label><div className="mt-1.5">{children}</div></div>; }
function Empty({ label }: { label: string }) { return <div className="py-10 text-center text-sm text-muted-foreground">{label}</div>; }



