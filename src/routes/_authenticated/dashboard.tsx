import { createFileRoute, Link, Outlet, useChildMatches } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Plus, Edit, Trash, Bookmark, Eye, LogOut, Settings, ShieldCheck } from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { SecurityTab } from "@/components/SecurityTab";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [{ title: "Dashboard — CodeForge" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: Dashboard,
});

type Profile = {
  display_name?: string | null;
  username?: string | null;
  bio?: string | null;
  github_url?: string | null;
  linkedin_url?: string | null;
  website_url?: string | null;
};

const emptyProfile: Profile = {
  display_name: "",
  username: "",
  bio: "",
  github_url: "",
  linkedin_url: "",
  website_url: "",
};

function Dashboard() {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [profileDraft, setProfileDraft] = useState<Profile>(emptyProfile);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  useEffect(() => {
    if (!user) return;

    const loadProfile = async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (data) {
        setProfile(data);
        setProfileDraft(data);
      }
    };

    void loadProfile();

    void supabase.from("user_roles").select("role").eq("user_id", user.id).then(({ data }) => {
      setIsAdmin((data ?? []).some((r) => r.role === "admin"));
    });
  }, [user]);

  const posts = useQuery({
    queryKey: ["my-posts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("posts").select("*").eq("author_id", user!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const bookmarks = useQuery({
    queryKey: ["my-bookmarks", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("bookmarks").select("post_id, posts(id,slug,title,excerpt,reading_time,category)").eq("user_id", user!.id);
      if (error) throw error;
      return data;
    },
  });

  const stats = {
    posts: posts.data?.length ?? 0,
    published: posts.data?.filter((p) => p.published).length ?? 0,
    views: posts.data?.reduce((a, b) => a + (b.views ?? 0), 0) ?? 0,
  };

  const deletePost = async (id: string) => {
    if (!confirm("Delete this post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Post deleted");
    void posts.refetch();
  };

  const startProfileEditing = () => {
    setProfileDraft({
      display_name: profile.display_name ?? "",
      username: profile.username ?? "",
      bio: profile.bio ?? "",
      github_url: profile.github_url ?? "",
      linkedin_url: profile.linkedin_url ?? "",
      website_url: profile.website_url ?? "",
    });
    setIsEditingProfile(true);
  };

  const cancelProfileEditing = () => {
    setProfileDraft({
      display_name: profile.display_name ?? "",
      username: profile.username ?? "",
      bio: profile.bio ?? "",
      github_url: profile.github_url ?? "",
      linkedin_url: profile.linkedin_url ?? "",
      website_url: profile.website_url ?? "",
    });
    setIsEditingProfile(false);
  };

  const saveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || isSavingProfile) return;

    const payload = {
      display_name: profileDraft.display_name ?? "",
      username: profileDraft.username ?? "",
      bio: profileDraft.bio ?? "",
      github_url: profileDraft.github_url ?? "",
      linkedin_url: profileDraft.linkedin_url ?? "",
      website_url: profileDraft.website_url ?? "",
    };

    setIsSavingProfile(true);
    const { data, error } = await supabase
      .from("profiles")
      .update(payload)
      .eq("id", user.id)
      .select("*")
      .single();
    setIsSavingProfile(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    setProfile(data ?? payload);
    setProfileDraft(data ?? payload);
    setIsEditingProfile(false);
    toast.success("Profile saved");
  };

  const childMatches = useChildMatches();
  if (childMatches.length > 0) return <Outlet />;

  return (
    <SiteLayout>
      <section className="dashboard-page mx-auto max-w-7xl min-w-0 px-4 pt-12">
        <div className="dashboard-page-header flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.18em] text-electric">Dashboard</div>
            <h1 className="dashboard-page-title mt-2 font-display text-4xl font-bold">Welcome back{profile.display_name ? `, ${profile.display_name}` : ""}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{user?.email}</p>
          </div>
          <div className="dashboard-page-actions flex gap-2">
            {isAdmin && (
              <Button asChild variant="outline" className="rounded-xl">
                <Link to="/admin"><ShieldCheck className="mr-1.5 h-4 w-4" />Admin</Link>
              </Button>
            )}
            <Button onClick={() => signOut().then(() => location.assign("/"))} variant="outline" className="rounded-xl">
              <LogOut className="mr-1.5 h-4 w-4" />Sign out
            </Button>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { l: "Total posts", v: stats.posts },
            { l: "Published", v: stats.published },
            { l: "Total views", v: stats.views },
          ].map((s) => (
            <div key={s.l} className="glass rounded-2xl p-5">
              <div className="text-xs text-muted-foreground">{s.l}</div>
              <div className="mt-1 font-display text-3xl font-bold gradient-text">{s.v}</div>
            </div>
          ))}
        </div>

        <Tabs defaultValue="posts" className="dashboard-tabs-root mt-10 w-full min-w-0">
          <TabsList className="dashboard-tabs-list">
            <TabsTrigger value="posts">My posts</TabsTrigger>
            <TabsTrigger value="bookmarks">Bookmarks</TabsTrigger>
            <TabsTrigger value="settings"><Settings className="mr-1.5 h-3 w-3" />Settings</TabsTrigger>
            <TabsTrigger value="security"><ShieldCheck className="mr-1.5 h-3 w-3" />Security</TabsTrigger>
          </TabsList>

          <TabsContent value="posts" className="mt-6">
            <div className="dashboard-new-post-row mb-4 flex justify-end">
              <Button asChild className="rounded-xl bg-gradient-to-r from-violet to-electric text-white">
                <Link to="/dashboard/new"><Plus className="mr-1.5 h-4 w-4" />New post</Link>
              </Button>
            </div>
            <div className="dashboard-post-list glass divide-y divide-border/40 rounded-2xl">
              {(posts.data ?? []).length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No posts yet. Create your first article.</div>}
              {(posts.data ?? []).map((p) => (
                <div key={p.id} className="dashboard-post-row flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="dashboard-post-copy min-w-0">
                    <div className="break-words font-semibold">{p.title}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {p.published ? <span className="text-electric">Published</span> : "Draft"} · <Eye className="ml-1 inline h-3 w-3" /> {p.views} views
                    </div>
                  </div>
                  <div className="dashboard-post-actions flex items-center gap-2">
                    {p.published && <Link to="/blogs/$slug" params={{ slug: p.slug }} className="text-xs text-electric">View</Link>}
                    <Button asChild size="sm" variant="outline" className="rounded-lg">
                      <Link to="/dashboard/edit/$id" params={{ id: p.id }}><Edit className="h-3.5 w-3.5" /></Link>
                    </Button>
                    <Button onClick={() => deletePost(p.id)} size="sm" variant="outline" className="rounded-lg text-destructive">
                      <Trash className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="bookmarks" className="mt-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {(bookmarks.data ?? []).length === 0 && <div className="glass md:col-span-2 lg:col-span-3 rounded-2xl p-10 text-center text-sm text-muted-foreground">No bookmarks yet. <Link to="/blogs" className="text-electric">Explore articles</Link>.</div>}
              {(bookmarks.data ?? []).map((b) => b.posts && (
                <Link key={b.post_id} to="/blogs/$slug" params={{ slug: b.posts.slug }} className="glass block rounded-2xl p-5 transition hover:-translate-y-0.5">
                  <div className="text-[10px] uppercase tracking-wider text-electric">{b.posts.category}</div>
                  <h3 className="mt-1 font-semibold"><Bookmark className="mr-1 inline h-3 w-3 fill-electric text-electric" />{b.posts.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{b.posts.excerpt}</p>
                </Link>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="settings" className="mt-6">
            <form onSubmit={saveProfile} className="dashboard-profile-form glass rounded-2xl p-6">
              <h3 className="font-display text-lg font-semibold">Profile settings</h3>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <FormField name="display_name" label="Display name" value={profileDraft.display_name ?? ""} disabled={!isEditingProfile} onChange={(value) => setProfileDraft((draft) => ({ ...draft, display_name: value }))} />
                <FormField name="username" label="Username" value={profileDraft.username ?? ""} disabled={!isEditingProfile} onChange={(value) => setProfileDraft((draft) => ({ ...draft, username: value }))} />
                <FormField name="github_url" label="GitHub URL" value={profileDraft.github_url ?? ""} disabled={!isEditingProfile} onChange={(value) => setProfileDraft((draft) => ({ ...draft, github_url: value }))} />
                <FormField name="linkedin_url" label="LinkedIn URL" value={profileDraft.linkedin_url ?? ""} disabled={!isEditingProfile} onChange={(value) => setProfileDraft((draft) => ({ ...draft, linkedin_url: value }))} />
                <FormField name="website_url" label="Website URL" value={profileDraft.website_url ?? ""} className="md:col-span-2" disabled={!isEditingProfile} onChange={(value) => setProfileDraft((draft) => ({ ...draft, website_url: value }))} />
                <div className="md:col-span-2">
                  <Label htmlFor="bio" className="text-xs">Bio</Label>
                  {isEditingProfile ? (
                    <Textarea
                      id="bio"
                      name="bio"
                      value={profileDraft.bio ?? ""}
                      onChange={(e) => setProfileDraft((draft) => ({ ...draft, bio: e.target.value }))}
                      className="mt-1.5 rounded-xl"
                      rows={3}
                      maxLength={500}
                    />
                  ) : (
                    <div className="mt-1.5 min-h-[72px] rounded-xl border border-input bg-background/40 px-3 py-2 text-sm leading-6 text-muted-foreground">
                      <ReactMarkdown>{profile.bio ?? ""}</ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                {isEditingProfile ? (
                  <>
                    <Button type="button" onClick={cancelProfileEditing} variant="outline" className="rounded-xl" disabled={isSavingProfile}>
                      Cancel
                    </Button>
                    <Button type="submit" className="rounded-xl bg-gradient-to-r from-violet to-electric text-white" disabled={isSavingProfile}>
                      {isSavingProfile ? "Saving…" : "Save changes"}
                    </Button>
                  </>
                ) : (
                  <Button type="button" onClick={startProfileEditing} variant="outline" className="rounded-xl">
                    Edit
                  </Button>
                )}
              </div>
            </form>
          </TabsContent>

          <TabsContent value="security" className="mt-6">
            <SecurityTab />
          </TabsContent>
        </Tabs>
      </section>
    </SiteLayout>
  );
}

function FormField({
  name,
  label,
  value,
  className,
  disabled = false,
  onChange,
}: {
  name: string;
  label: string;
  value: string;
  className?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className={className}>
      <Label htmlFor={name} className="text-xs">{label}</Label>
      <Input
        id={name}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="mt-1.5 rounded-xl disabled:cursor-not-allowed disabled:opacity-50"
      />
    </div>
  );
}
