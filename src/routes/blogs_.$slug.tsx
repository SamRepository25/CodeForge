import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Heart, Bookmark, Clock, ArrowLeft, Send } from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { submitGuestComment } from "@/lib/comment.functions";
import { ProtectedImage } from "@/components/ProtectedImage";
import {
  getBlogEngagement,
  getOrCreateBlogVisitorToken,
  toggleBlogEngagement,
} from "@/lib/blog-engagement.functions";

function toSafeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export const Route = createFileRoute("/blogs_/$slug")({
  loader: async ({ params }) => {
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("slug", params.slug)
      .eq("published", true)
      .maybeSingle();
    if (error) throw error;
    if (!data) return { meta: null };

    const { data: author } = await supabase
      .from("profiles")
      .select("display_name, username")
      .eq("id", data.author_id)
      .maybeSingle();

    return { meta: { ...data, profiles: author ?? null } };
  },
  head: ({ params, loaderData }) => {
    const url = `https://codeforgedev.vercel.app/blogs/${params.slug}`;
    const m = loaderData?.meta;
    const title = m?.title ? `${m.title} — CodeForge` : "Article — CodeForge";
    const description = m?.excerpt ?? "Technical article from the CodeForge Journal.";
    const image = m?.cover_image ?? "https://codeforgedev.vercel.app/og-image.png";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "og:image", content: image },
        { name: "twitter:image", content: image },
        ...(m?.created_at ? [{ property: "article:published_time", content: m.created_at } as const] : []),
        ...(m?.updated_at ? [{ property: "article:modified_time", content: m.updated_at } as const] : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: m
        ? [
            {
              type: "application/ld+json",
              children: toSafeJsonLd({
                "@context": "https://schema.org",
                "@type": "Article",
                headline: m.title,
                description,
                image,
                url,
                datePublished: m.created_at,
                dateModified: m.updated_at ?? m.created_at,
                keywords: (m.tags ?? []).join(", "),
                author: {
                  "@type": "Person",
                  name: m.profiles?.display_name ?? m.profiles?.username ?? "B SIMAK AHMED",
                },
                publisher: { "@type": "Organization", name: "CodeForge" },
                mainEntityOfPage: url,
              }),
            },
          ]
        : [],
    };
  },
  component: PostPage,
});


function PostPage() {
  const { slug } = Route.useParams();
  const router = useRouter();
  const [visitorToken, setVisitorId] = useState<string | null>(null);

  useEffect(() => {
    const storageKey = "codeforge_visitor_token";
    const existingToken = window.localStorage.getItem(storageKey);
    window.localStorage.removeItem("codeforge_visitor_id");

    void getOrCreateBlogVisitorToken({ data: { token: existingToken ?? "" } })
      .then(({ token }) => {
        window.localStorage.setItem(storageKey, token);
        setVisitorId(token);
      })
      .catch(() => {
        toast.error("Unable to prepare blog reactions. Please refresh the page.");
      });
  }, []);


const loaderData = Route.useLoaderData();
const post = useQuery({
  queryKey: ["post", slug],
  staleTime: 60_000,
  initialData: loaderData.meta ?? undefined,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();

    if (error) {
      console.error("[CodeForge] Failed to load blog post:", error);
      throw error;
    }

    // Fetch the author separately instead of relying on PostgREST's embedded
    // relationship inference. A missing/stale FK relationship must not make
    // an otherwise valid published article fail to load.
    if (!data) return null;

    const { data: author, error: authorError } = await supabase
      .from("profiles")
      .select("display_name, username")
      .eq("id", data.author_id)
      .maybeSingle();

    if (authorError) {
      console.warn("[CodeForge] Could not load blog author profile:", authorError);
    }

    return { ...data, profiles: author ?? null };
  },
});
  const engagement = useQuery({
    queryKey: ["blog-engagement", post.data?.id, visitorToken],
    enabled: !!post.data?.id && !!visitorToken,
    queryFn: () =>
      getBlogEngagement({
        data: { postId: post.data!.id, visitorToken: visitorToken! },
      }),
  });

  const comments = useQuery({
    queryKey: ["comments", post.data?.id],
    enabled: !!post.data?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("guest_comments")
        .select("id,name,content,created_at")
        .eq("post_id", post.data!.id)
        .eq("approved", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const related = useQuery({
    queryKey: ["related", post.data?.category, post.data?.id],
    enabled: !!post.data?.id,
    queryFn: async () => {
      const { data } = await supabase.from("posts").select("id,slug,title,reading_time").eq("published", true).neq("id", post.data!.id).limit(3);
      return data ?? [];
    },
  });

  // bump views
  useEffect(() => {
    if (post.data?.id) {
      void supabase.rpc("increment_post_views", { p_post_id: post.data.id });
    }
  }, [post.data?.id]);

  if (post.isLoading) return <SiteLayout><div className="mx-auto max-w-3xl px-4 py-20"><div className="glass h-96 rounded-2xl shimmer" /></div></SiteLayout>;

  if (post.isError) {
    return (
      <SiteLayout>
        <main className="mx-auto max-w-3xl px-4 py-24 text-center">
          <div className="glass rounded-2xl p-8 sm:p-12">
            <h1 className="font-display text-2xl font-bold">This article couldn’t be loaded</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Something went wrong while loading this article. Please try again.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => void post.refetch()} className="rounded-lg">Try again</Button>
              <Button asChild variant="outline" className="rounded-lg">
                <Link to="/blogs">Back to Journal</Link>
              </Button>
            </div>
          </div>
        </main>
      </SiteLayout>
    );
  }

  if (!post.data) {
    return (
      <SiteLayout>
        <main className="mx-auto max-w-3xl px-4 py-24 text-center">
          <div className="glass rounded-2xl p-8 sm:p-12">
            <h1 className="font-display text-2xl font-bold">Article not found</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              This article may have been unpublished or the link may be incorrect.
            </p>
            <div className="mt-6">
              <Button asChild variant="outline" className="rounded-lg">
                <Link to="/blogs">Back to blogs</Link>
              </Button>
            </div>
          </div>
        </main>
      </SiteLayout>
    );
  }
  const p = post.data;

  const toggleLike = async () => {
    if (!visitorToken || !engagement.data) {
      toast.error("Please wait while reactions are loading.");
      return;
    }

    try {
      await toggleBlogEngagement({
        data: {
          postId: p.id,
          visitorToken: visitorToken,
          kind: "like",
          active: !engagement.data.liked,
        },
      });
      await engagement.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update your like.");
    }
  };

  const toggleBookmark = async () => {
    if (!visitorToken || !engagement.data) {
      toast.error("Please wait while reactions are loading.");
      return;
    }

    try {
      await toggleBlogEngagement({
        data: {
          postId: p.id,
          visitorToken: visitorToken,
          kind: "bookmark",
          active: !engagement.data.bookmarked,
        },
      });
      toast.success(engagement.data.bookmarked ? "Bookmark removed" : "Bookmarked");
      await engagement.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update your bookmark.");
    }
  };

  return (
    <SiteLayout>
      <article className="mx-auto max-w-3xl px-4 pt-12 pb-20">
        <button onClick={() => router.history.back()} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back</button>

        <div className="mt-6 text-xs uppercase tracking-wider text-electric">{p.category}</div>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight md:text-5xl">{p.title}</h1>
        {p.excerpt && <p className="mt-4 text-lg text-muted-foreground">{p.excerpt}</p>}

        <div className="mt-6 flex items-center gap-3 border-b border-border/40 pb-6">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-violet to-electric text-sm font-bold text-white">
            {"C"}
          </div>
          <div className="flex-1 text-sm">
            <div className="font-medium">{p.profiles?.display_name ?? p.profiles?.username ?? "Author"}</div>
            <div className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString()} · <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{p.reading_time} min read</span></div>
          </div>
          <button onClick={toggleLike} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${engagement.data?.liked ? "border-violet text-violet" : "border-border/60 text-muted-foreground hover:text-foreground"}`}>
            <Heart className={`h-3.5 w-3.5 ${engagement.data?.liked ? "fill-violet" : ""}`} />{engagement.data?.likesCount ?? 0}
          </button>
          <button onClick={toggleBookmark} aria-label="Bookmark article" className={`grid h-8 w-8 place-items-center rounded-full border transition ${engagement.data?.bookmarked ? "border-electric text-electric" : "border-border/60 text-muted-foreground hover:text-foreground"}`}>
            <Bookmark className={`h-3.5 w-3.5 ${engagement.data?.bookmarked ? "fill-electric" : ""}`} />
          </button>
        </div>

        <div className="prose-content mt-10 min-w-0 max-w-full text-base leading-relaxed">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            skipHtml
            components={{
              table: ({ children }) => (
                <div className="prose-table-wrap">
                  <table>{children}</table>
                </div>
              ),
              img: ({ src, alt }) =>
                typeof src === "string" ? (
                  <ProtectedImage
                    src={src}
                    alt={alt ?? ""}
                    containerClassName="my-4 rounded-xl"
                    className="rounded-xl"
                    loading="lazy"
                  />
                ) : null,
            }}
          >
            {p.content}
          </ReactMarkdown>
        </div>
        <div className="mt-8 flex flex-wrap gap-1.5">
          {(p.tags ?? []).map((t) => (
            <span key={t} className="rounded-md border border-border/60 px-2 py-0.5 text-[10px] font-mono text-muted-foreground">#{t}</span>
          ))}
        </div>

        {/* Comments */}
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold">Comments</h2>
          <CommentForm postId={p.id} onPosted={() => comments.refetch()} />
          <div className="mt-6 space-y-4">
            {(comments.data ?? []).map((c) => (
              <div key={c.id} className="glass rounded-2xl p-4">
                <div className="flex items-center gap-2 text-xs">
                  <div className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-violet to-electric text-[10px] font-bold text-white">
                    {(c.name ?? "?").slice(0, 1).toUpperCase()}
                  </div>
                  <div className="font-medium">{c.name ?? "Guest"}</div>
                  <span className="text-muted-foreground">· {new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <p className="mt-2 text-sm">{c.content}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Related */}
        {(related.data ?? []).length > 0 && (
          <section className="mt-16">
            <h2 className="font-display text-2xl font-bold">Related articles</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {related.data!.map((r) => (
                <Link key={r.id} to="/blogs/$slug" params={{ slug: r.slug }} className="glass rounded-xl p-4 transition hover:-translate-y-0.5">
                  <h3 className="text-sm font-semibold">{r.title}</h3>
                  <div className="mt-2 text-xs text-muted-foreground"><Clock className="mr-1 inline h-3 w-3" />{r.reading_time} min</div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </SiteLayout>
  );
}

function CommentForm({ postId, onPosted }: { postId: string; onPosted: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [text, setText] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [formLoadedAt] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim() || !email.trim() || !text.trim()) {
      toast.error("Name, email, and comment are required.");
      return;
    }
    if (!turnstileToken) {
      toast.error("Please complete the spam check.");
      return;
    }

    setBusy(true);
    try {
      await submitGuestComment({
        data: {
          postId,
          name,
          email,
          content: text,
          turnstileToken,
          formLoadedAt,
        },
      });
      setName("");
      setEmail("");
      setText("");
      setTurnstileToken("");
      toast.success("Comment submitted for review.");
      onPosted();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't submit your comment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="rounded-xl"
          maxLength={100}
        />
        <Input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          placeholder="Your email"
          className="rounded-xl"
          maxLength={255}
        />
      </div>
      <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a thoughtful comment..." className="mt-3 rounded-xl" rows={3} maxLength={1000} />
      <TurnstileWidget action="comment" invisible onToken={setTurnstileToken} />
      <div className="mt-2 flex justify-end">
        <Button onClick={submit} disabled={busy || !name.trim() || !email.trim() || !text.trim() || !turnstileToken} className="rounded-lg bg-gradient-to-r from-violet to-electric text-white">
          <Send className="mr-1.5 h-3.5 w-3.5" />Post comment
        </Button>
      </div>
    </div>
  );
}
