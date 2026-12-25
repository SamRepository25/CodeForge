import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Github } from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/projects_/$slug")({
  loader: async ({ params }) => {
    const { data } = await supabase
      .from("projects")
      .select("title,description,image_url,category")
      .eq("slug", params.slug)
      .maybeSingle();
    return { meta: data };
  },
  head: ({ params, loaderData }) => {
    const title = loaderData?.meta?.title
      ? `${loaderData.meta.title} — CodeForge Case Study`
      : "Project Case Study — CodeForge";
    const description = loaderData?.meta?.description ?? "A project case study from CodeForge.";
    const url = `https://codeforgedev.vercel.app/projects/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: ProjectCaseStudy,
});

type Project = {
  id: string;
  title: string;
  slug: string;
  category: string | null;
  description: string;
  long_description: string | null;
  image_url: string | null;
  tags: string[] | null;
  github_url: string | null;
  live_url: string | null;
};

function ProjectCaseStudy() {
  const { slug } = Route.useParams();
  const project = useQuery({
    queryKey: ["project-case-study", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("id,title,slug,category,description,long_description,image_url,tags,github_url,live_url")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data as Project | null;
    },
  });

  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
        <Link to="/projects" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-electric">
          <ArrowLeft className="h-4 w-4" />All projects
        </Link>

        {project.isLoading ? (
          <div className="mt-8 h-80 animate-pulse rounded-2xl bg-card/60" />
        ) : project.isError ? (
          <div role="alert" className="mt-8 rounded-2xl border border-border/70 p-8">
            <h1 className="font-semibold text-xl">This case study could not be loaded</h1>
            <p className="mt-2 text-sm text-muted-foreground">Please try again in a moment.</p>
            <Button onClick={() => void project.refetch()} className="mt-5">Try again</Button>
          </div>
        ) : !project.data ? (
          <div className="mt-8 rounded-2xl border border-border/70 p-8">
            <h1 className="font-semibold text-xl">Project not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">This project may have been removed or the link may be incorrect.</p>
            <Button asChild variant="outline" className="mt-5"><Link to="/projects">Browse projects</Link></Button>
          </div>
        ) : (
          <article className="mt-8">
            <div className="editorial-kicker text-electric">{project.data.category ?? "Project case study"}</div>
            <h1 className="editorial-display mt-4 text-4xl leading-tight text-foreground sm:text-5xl md:text-6xl">{project.data.title}</h1>
            <p className="mt-5 max-w-3xl text-base leading-8 text-muted-foreground sm:text-lg">{project.data.description}</p>

            {project.data.image_url && (
              <img src={project.data.image_url} alt={project.data.title + " project screenshot"} className="mt-9 aspect-video w-full rounded-2xl border border-border/70 object-cover" />
            )}

            <div className="mt-7 flex flex-wrap gap-2">
              {(project.data.tags ?? []).map((tag) => (
                <span key={tag} className="rounded-full border border-border/70 px-3 py-1.5 text-xs text-muted-foreground">{tag}</span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3 border-b border-border/70 pb-8">
              {project.data.live_url && <a href={project.data.live_url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-electric px-5 text-sm font-semibold text-background hover:bg-accent">View live project <ExternalLink className="h-4 w-4" /></a>}
              {project.data.github_url && <a href={project.data.github_url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border/70 px-5 text-sm font-medium text-foreground hover:border-electric/50"><Github className="h-4 w-4" />Source code</a>}
            </div>

            <section className="prose-content mt-10 min-w-0 max-w-full text-base leading-relaxed">
              <h2 className="mb-4 font-display text-2xl font-semibold text-foreground">Project case study</h2>
              {project.data.long_description ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{project.data.long_description}</ReactMarkdown>
              ) : (
                <p className="text-muted-foreground">A detailed case study has not been added yet. The project overview above describes the work currently published. More implementation details will be added here.</p>
              )}
            </section>
          </article>
        )}
      </main>
    </SiteLayout>
  );
}
