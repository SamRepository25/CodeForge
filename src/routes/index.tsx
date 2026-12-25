import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Activity, ArrowDownRight, ArrowRight, BookOpen, CalendarDays, Code2, Cpu,
  ExternalLink, Github, GraduationCap, Layers, Linkedin, Network, ShieldCheck
} from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useEditMode } from "@/contexts/EditModeContext";
import { EditableText } from "@/components/edit/EditableText";
import { toast } from "sonner";

const SITE_URL = "https://codeforgedev.vercel.app";
const OG_IMAGE = "https://codeforgedev.vercel.app/og-image.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CodeForge — Developer Portfolio & Technical Blog" },
      { name: "description", content: "A personal portfolio for software projects, cybersecurity experiments, networking work, and technical notes." },
      { name: "keywords", content: "developer portfolio, software projects, cybersecurity, networking, Python, React, TypeScript, technical blog" },
      { property: "og:title", content: "CodeForge — Developer Portfolio & Technical Blog" },
      { property: "og:description", content: "Projects, experiments, technical notes, and things worth building." },
      { property: "og:url", content: SITE_URL + "/" },
      { property: "og:image", content: OG_IMAGE },
      { name: "twitter:image", content: OG_IMAGE },
      { name: "twitter:title", content: "CodeForge — Developer Portfolio & Technical Blog" },
      { name: "twitter:description", content: "Projects, experiments, technical notes, and things worth building." },
    ],
    links: [{ rel: "canonical", href: SITE_URL + "/" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Person",
        name: "CodeForge",
        url: SITE_URL,
        jobTitle: "Computer Science Student & Developer",
        sameAs: ["https://github.com/SamRepository25", "https://linkedin.com/in/simakahmed"],
      }),
    }],
  }),
  component: Home,
});

type FeaturedProject = {
  id: string;
  title: string;
  slug: string;
  category: string | null;
  description: string;
  tags: string[] | null;
  github_url: string | null;
  live_url: string | null;
  coming_soon: boolean | null;
};

function Home() {
  const qc = useQueryClient();
  const { editMode } = useEditMode();

  const featuredProjects = useQuery({
    queryKey: ["projects", "featured"],
    queryFn: async () => {
      const { data, error } = await supabase.from("projects").select("*").order("order_index");
      if (error) throw error;
      const priority = (project: { title?: string | null; slug?: string | null }) => {
        const title = (project.title ?? "").toLowerCase();
        const slug = (project.slug ?? "").toLowerCase();
        if (slug.includes("vulnerability") || (title.includes("vulnerability") && title.includes("assessment"))) return 0;
        if (slug.includes("adaptive-learning") || title.includes("adaptive learning schedule planner")) return 1;
        if (slug.includes("linux-system-monitor") || title === "linux system monitor") return 2;
        return 99;
      };
      return (data ?? [])
        .filter((project) => priority(project) < 99)
        .sort((a, b) => priority(a) - priority(b)) as FeaturedProject[];
    },
  });

  const settings = useQuery({
    queryKey: ["site_settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("key,value");
      if (error) throw error;
      const map: Record<string, string> = {};
      (data ?? []).forEach((row) => { map[row.key] = row.value ?? ""; });
      return map;
    },
  });

  const saveSetting = async (key: string, value: string) => {
    const { error } = await supabase.from("site_settings").upsert({
      key, value, updated_at: new Date().toISOString()
    });
    if (error) {
      toast.error("Could not save this setting. Please try again.");
      throw error;
    }
    await qc.invalidateQueries({ queryKey: ["site_settings"] });
    toast.success("Homepage content updated.");
  };

  const s = settings.data ?? {};
  const savedHeroTitle = s.hero_title?.trim();
  const legacyHeroTitles = ["Build, learn and share.", "Build, learn, and share."];
  const heroTitle = !savedHeroTitle || legacyHeroTitles.includes(savedHeroTitle)
    ? "Forge Ideas into Reality."
    : savedHeroTitle;

  const posts = useQuery({
    queryKey: ["posts", "featured"],
    queryFn: async () => {
      const { data, error } = await supabase.from("posts")
        .select("id,slug,title,excerpt,cover_image,category,reading_time,created_at")
        .eq("published", true)
        .order("created_at", { ascending: false })
        .limit(3);
      if (error) throw error;
      return data ?? [];
    },
  });

  const projects = featuredProjects.data ?? [];
  const primaryProject = projects[0];
  const secondaryProjects = projects.slice(1, 3);
  const featuredPost = posts.data?.[0];
  const secondaryPosts = posts.data?.slice(1) ?? [];

  return (
    <SiteLayout>
      <section className="editorial-hero relative isolate overflow-hidden">
        <div className="editorial-hero-grid" aria-hidden="true" />
        <div className="editorial-hero-glow" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-16 sm:px-8 md:pb-28 md:pt-24 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10 lg:px-10">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }} className="relative z-10">
            <div className="editorial-kicker mb-7 flex items-center gap-3">
              <span className="h-px w-8 bg-electric" />
              <span>Independent developer platform</span>
            </div>
            <div className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-electric shadow-[0_0_12px_rgba(96,255,95,0.8)]" />
              CSE STUDENT · DEVELOPER · BUILDER
            </div>
            <h1 className="editorial-display max-w-3xl text-5xl leading-[0.98] tracking-[-0.055em] text-foreground sm:text-6xl md:text-7xl xl:text-[5.5rem]">
              {editMode ? (
                <EditableText value={heroTitle} onSave={(value) => saveSetting("hero_title", value)}
                  as="span" className="editorial-display text-5xl leading-[0.98] tracking-[-0.055em] sm:text-6xl md:text-7xl xl:text-[5.5rem]" />
              ) : (
                heroTitle === "Forge Ideas into Reality." ? (
                  <>Forge Ideas<br /><span className="editorial-accent">into Reality.</span></>
                ) : (
                  <span className="editorial-accent">{heroTitle}</span>
                )
              )}
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
              <EditableText
                value={s.hero_description ?? "A personal space for projects, experiments, technical notes, and the things I'm learning along the way."}
                onSave={(value) => saveSetting("hero_description", value)}
                as="span" multiline
              />
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-12 rounded-full bg-electric px-6 font-semibold text-background shadow-[0_8px_30px_rgba(96,255,95,0.14)] transition duration-300 hover:-translate-y-0.5 hover:bg-accent">
                <Link to="/projects">Explore selected work <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-full border-border/80 bg-transparent px-6 text-foreground hover:border-electric/50 hover:bg-electric/[0.06]">
                <Link to="/about">A little about me</Link>
              </Button>
            </div>
            <div className="mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-border/70 pt-5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-2"><Code2 className="h-3.5 w-3.5 text-electric" />Software development</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-electric" />Cybersecurity</span>
              <span className="inline-flex items-center gap-2"><Network className="h-3.5 w-3.5 text-electric" />Networking</span>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: "easeOut" }}
            className="relative mx-auto w-full max-w-xl lg:ml-auto" aria-label="CodeForge areas of focus">
            <div className="editorial-hero-art relative overflow-hidden rounded-[1.75rem] border border-electric/20 p-5 sm:p-7">
              <div className="absolute inset-0 editorial-art-grid opacity-60" aria-hidden="true" />
              <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">CodeForge / Field Notes</span>
                <span className="font-mono text-[10px] text-electric">CF—001</span>
              </div>
              <div className="relative z-10 flex min-h-[245px] items-center justify-center py-8 sm:min-h-[290px]">
                <div className="editorial-orbit editorial-orbit-one" />
                <div className="editorial-orbit editorial-orbit-two" />
                <div className="editorial-orbit editorial-orbit-three" />
                <div className="editorial-hero-emblem"><ShieldCheck className="h-12 w-12 text-electric sm:h-14 sm:w-14" strokeWidth={1.25} /></div>
                <span className="absolute left-[7%] top-[18%] font-mono text-[9px] tracking-[0.18em] text-muted-foreground">SECURE BY DESIGN</span>
                <span className="absolute bottom-[15%] right-[4%] font-mono text-[9px] tracking-[0.18em] text-muted-foreground">SYSTEMS / 01</span>
                <span className="absolute right-[12%] top-[22%] h-2 w-2 rounded-full bg-electric shadow-[0_0_18px_rgba(96,255,95,0.8)]" />
                <span className="absolute bottom-[24%] left-[13%] h-1.5 w-1.5 rounded-full bg-accent" />
              </div>
              <div className="relative z-10 grid grid-cols-3 border-t border-white/10 pt-4">
                {[
                  { number: "01", label: "Security" },
                  { number: "02", label: "Systems" },
                  { number: "03", label: "Development" },
                ].map((item) => (
                  <div key={item.number} className="border-r border-white/10 pl-3 last:border-r-0 first:pl-0">
                    <div className="font-mono text-[10px] text-electric">{item.number}</div>
                    <div className="mt-1 text-xs text-foreground">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-5 -left-3 hidden rounded-full border border-border/70 bg-background px-4 py-2 font-mono text-[10px] tracking-[0.12em] text-muted-foreground shadow-xl sm:block">
              BUILD · LEARN · SHARE
            </div>
          </motion.div>
        </div>
        <div className="editorial-scroll-cue mx-auto flex max-w-7xl items-center gap-3 px-5 pb-7 sm:px-8 lg:px-10">
          <span className="h-px w-8 bg-electric/60" />
          <span className="editorial-kicker">Scroll to explore</span>
          <ArrowDownRight className="h-3.5 w-3.5 text-electric" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">
        <div className="grid gap-5 border-y border-border/70 py-7 sm:grid-cols-3 sm:gap-0">
          {[
            { number: "01", title: "Build", detail: "Practical projects and experiments." },
            { number: "02", title: "Learn", detail: "Explore the systems behind technology." },
            { number: "03", title: "Share", detail: "Document ideas and lessons learned." },
          ].map((item, index) => (
            <div key={item.number}
              className={"flex items-start gap-4 sm:px-6 " + (index === 0 ? "sm:pl-0 " : "") + (index === 2 ? "sm:pr-0 " : "") + (index !== 2 ? "sm:border-r sm:border-border/70" : "")}>
              <span className="font-mono text-xs text-electric">{item.number}</span>
              <div><h2 className="editorial-display text-2xl text-foreground">{item.title}</h2><p className="mt-1 text-sm text-muted-foreground">{item.detail}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-24 lg:px-10">
        <SectionHeading eyebrow="01 / Selected work" title="A closer look at what I've built."
          description="A small selection of projects shaped by curiosity, practical problem-solving and a love for learning."
          cta={{ to: "/projects", label: "Explore all projects" }} />

        {featuredProjects.isLoading ? (
          <div className="mt-12 space-y-5">
            <div className="h-[420px] animate-pulse rounded-[1.5rem] border border-border/60 bg-card/60" />
            <div className="grid gap-5 md:grid-cols-2"><div className="h-64 animate-pulse rounded-2xl bg-card/60" /><div className="h-64 animate-pulse rounded-2xl bg-card/60" /></div>
          </div>
        ) : featuredProjects.isError ? (
          <div role="alert" className="mt-10 border-y border-border/70 py-10">
            <p className="text-sm text-muted-foreground">Selected projects could not be loaded. Please try again.</p>
            <button type="button" onClick={() => void featuredProjects.refetch()} className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-electric hover:text-accent">
              Retry loading projects <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : primaryProject ? (
          <>
            <motion.article initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.55 }}
              className="mt-12 grid overflow-hidden rounded-[1.5rem] border border-border/80 bg-card/35 lg:grid-cols-[1.02fr_0.98fr]">
              <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
                <div className="editorial-kicker flex items-center gap-3"><span>Featured project</span><span className="h-px w-8 bg-electric/60" /><span>001</span></div>
                <div className="mt-7 text-xs font-medium uppercase tracking-[0.16em] text-electric">{primaryProject.category ?? "Cybersecurity"}</div>
                <h3 className="editorial-display mt-3 text-3xl leading-tight text-foreground sm:text-4xl lg:text-5xl">{primaryProject.title}</h3>
                <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">{primaryProject.description}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {(primaryProject.tags ?? []).map((tag) => <span key={tag} className="border-b border-border/80 pb-1 pr-2 font-mono text-[11px] text-muted-foreground">{tag}</span>)}
                </div>
                <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Link to="/projects" className="inline-flex items-center gap-2 text-sm font-semibold text-electric transition-colors hover:text-accent">View project details <ArrowUpRightIcon /></Link>
                  {primaryProject.live_url && <a href={primaryProject.live_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">Live project <ExternalLink className="h-3.5 w-3.5" /></a>}
                  {primaryProject.github_url && <a href={primaryProject.github_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">Source <Github className="h-3.5 w-3.5" /></a>}
                </div>
              </div>
              <ProjectArtwork index={0} title={primaryProject.title} />
            </motion.article>

            {secondaryProjects.length > 0 && (
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                {secondaryProjects.map((project, index) => (
                  <motion.article key={project.id} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.5, delay: index * 0.08 }}
                    className="group border-t border-border/80 pt-5">
                    <ProjectArtwork index={index + 1} title={project.title} compact />
                    <div className="mt-6 flex items-start justify-between gap-4">
                      <div>
                        <div className="editorial-kicker text-electric">Project / 00{index + 2} · {project.category ?? "Development"}</div>
                        <h3 className="editorial-display mt-3 text-2xl leading-tight text-foreground sm:text-3xl">{project.title}</h3>
                      </div>
                      <Link to="/projects" aria-label={"View " + project.title + " in all projects"}
                        className="mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border/80 text-muted-foreground transition-all group-hover:border-electric/50 group-hover:text-electric">
                        <ArrowUpRightIcon />
                      </Link>
                    </div>
                    <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">{project.description}</p>
                    <div className="mt-4 flex flex-wrap gap-2">{(project.tags ?? []).slice(0, 4).map((tag) => <span key={tag} className="font-mono text-[10px] text-muted-foreground">{tag}</span>)}</div>
                    <div className="mt-5 flex flex-wrap gap-4">
                      {project.live_url && <a href={project.live_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium text-electric hover:text-accent">Live project <ExternalLink className="h-3 w-3" /></a>}
                      {project.github_url && <a href={project.github_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">Source <Github className="h-3 w-3" /></a>}
                    </div>
                  </motion.article>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="mt-10 border-y border-border/70 py-12 text-sm text-muted-foreground">No selected projects are available yet.</div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20 lg:px-10">
        <div className="grid gap-10 border-y border-border/70 py-10 md:grid-cols-[0.75fr_1.25fr] md:gap-16 md:py-14">
          <div><div className="editorial-kicker">02 / The approach</div><h2 className="editorial-display mt-4 max-w-sm text-4xl leading-[1.05] text-foreground sm:text-5xl">Build with purpose. Learn by doing.</h2></div>
          <div className="grid gap-7 sm:grid-cols-3 sm:gap-5">
            {[
              { number: "01", title: "Build", text: "Useful projects that solve a real problem or teach me something new.", icon: Code2, to: "/projects" as const },
              { number: "02", title: "Learn", text: "Explore cybersecurity, networking and the systems behind the tools I use.", icon: GraduationCap, to: "/about" as const },
              { number: "03", title: "Share", text: "Technical notes and practical write-ups from things I've worked through.", icon: BookOpen, to: "/blogs" as const },
            ].map((item) => (
              <Link key={item.number} to={item.to} className="group block">
                <div className="flex items-center justify-between border-b border-border/70 pb-4"><span className="font-mono text-xs text-electric">{item.number}</span><item.icon className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-electric" /></div>
                <h3 className="editorial-display mt-5 text-2xl text-foreground">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.text}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-electric">Explore <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20 lg:px-10">
        <SectionHeading eyebrow="03 / Tools & technology" title="A stack built around learning."
          description="The tools and technologies I use to turn ideas into working projects." />
        <div className="mt-10 grid gap-8 border-y border-border/70 py-8 md:grid-cols-3 md:gap-0">
          {[
            { title: "Web", icon: Layers, items: ["React", "TypeScript", "Tailwind CSS", "TanStack Router", "Framer Motion"] },
            { title: "Backend & Data", icon: Code2, items: ["Python", "Flask", "Supabase", "PostgreSQL", "REST APIs"] },
            { title: "Developer Tools", icon: Cpu, items: ["Git", "GitHub", "VS Code", "Linux", "Vercel"] },
          ].map((group, index) => (
            <div key={group.title} className={"md:px-7 " + (index === 0 ? "md:pl-0 " : "") + (index === 2 ? "md:pr-0 " : "") + (index !== 2 ? "md:border-r md:border-border/70" : "")}>
              <div className="flex items-center gap-3"><group.icon className="h-4 w-4 text-electric" /><h3 className="text-sm font-semibold text-foreground">{group.title}</h3></div>
              <ul className="mt-5 space-y-3">{group.items.map((item) => <li key={item} className="flex items-center gap-3 text-sm text-muted-foreground"><span className="h-1 w-1 rounded-full bg-electric/70" />{item}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-24 lg:px-10">
        <SectionHeading eyebrow="04 / Field notes" title="Notes from the journey."
          description="Ideas, discoveries and practical lessons worth keeping."
          cta={{ to: "/blogs", label: "Read all writing" }} />
        {posts.isLoading ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2"><div className="h-72 animate-pulse rounded-2xl bg-card/60" /><div className="h-72 animate-pulse rounded-2xl bg-card/60" /></div>
        ) : posts.isError ? (
          <div role="alert" className="mt-8 border-y border-border/70 py-8 text-sm text-muted-foreground">Articles could not be loaded. Visit the blog to try again.</div>
        ) : featuredPost ? (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <Link to="/blogs/$slug" params={{ slug: featuredPost.slug }} className="group block">
              <div className="relative flex min-h-[250px] items-end overflow-hidden rounded-[1.35rem] border border-border/80 bg-card sm:min-h-[340px]">
                {featuredPost.cover_image ? (
                  <img src={featuredPost.cover_image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.025]" />
                ) : (
                  <div className="absolute inset-0 editorial-post-art"><BookOpen className="absolute right-10 top-10 h-16 w-16 text-electric/35" strokeWidth={1} /><span className="absolute bottom-8 left-8 font-mono text-xs tracking-[0.2em] text-electric/70">CODEFORGE / NOTES</span></div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/55 to-transparent" />
                <div className="relative z-10 max-w-2xl p-6 sm:p-9">
                  <div className="editorial-kicker text-electric">{featuredPost.category ?? "Article"}</div>
                  <h3 className="editorial-display mt-3 text-3xl leading-tight text-foreground sm:text-4xl">{featuredPost.title}</h3>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-foreground">{featuredPost.excerpt}</p>
                  <div className="mt-5 flex items-center gap-3 text-xs text-muted-foreground"><span>{featuredPost.reading_time} min read</span><span className="h-1 w-1 rounded-full bg-electric" /><span className="inline-flex items-center gap-1.5 text-electric">Read article <ArrowRight className="h-3 w-3" /></span></div>
                </div>
              </div>
            </Link>
            <div className="flex flex-col">
              <div className="editorial-kicker border-b border-border/70 pb-4">More recent writing</div>
              {secondaryPosts.length > 0 ? secondaryPosts.map((post, index) => (
                <Link key={post.id} to="/blogs/$slug" params={{ slug: post.slug }} className="group border-b border-border/70 py-6">
                  <div className="flex items-center justify-between gap-4"><span className="editorial-kicker text-electric">{post.category ?? "Article"}</span><span className="font-mono text-[10px] text-muted-foreground">0{index + 2}</span></div>
                  <h3 className="editorial-display mt-3 text-2xl leading-snug text-foreground transition-colors group-hover:text-electric">{post.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{post.excerpt}</p>
                  <span className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground">{post.reading_time} min read <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" /></span>
                </Link>
              )) : <p className="py-6 text-sm text-muted-foreground">This is the latest published article. More writing will appear here as it is published.</p>}
            </div>
          </div>
        ) : (
          <div className="mt-8 border-y border-border/70 py-10 text-sm text-muted-foreground">No published posts yet.</div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20 lg:px-10">
        <div className="grid gap-8 border-y border-border/70 py-12 md:grid-cols-[0.9fr_1.1fr] md:items-center md:gap-16 md:py-16">
          <div><div className="editorial-kicker">05 / The person behind the projects</div><h2 className="editorial-display mt-5 text-4xl leading-[1.05] text-foreground sm:text-5xl">Curious about how things work.</h2></div>
          <div>
            <p className="text-base leading-8 text-muted-foreground">I'm a computer science student interested in cybersecurity, cloud and IT infrastructure, networking and software development. CodeForge is where I bring projects together, explore ideas and share what I learn along the way.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild variant="outline" className="h-11 rounded-full border-border/80 bg-transparent px-5 hover:border-electric/50 hover:bg-electric/[0.06]"><Link to="/about">More about me <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
              <a href="https://github.com/SamRepository25" target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm text-muted-foreground transition-colors hover:text-electric"><Github className="h-4 w-4" />GitHub</a>
              <a href="https://linkedin.com/in/simakahmed" target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm text-muted-foreground transition-colors hover:text-electric"><Linkedin className="h-4 w-4" />LinkedIn</a>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-24 pt-12 sm:px-8 md:pb-28 lg:px-10">
        <div className="relative overflow-hidden rounded-[1.5rem] border border-electric/20 bg-card/45 px-6 py-12 sm:px-10 md:py-16">
          <div className="editorial-cta-glow" aria-hidden="true" />
          <div className="relative z-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="editorial-kicker text-electric">06 / Start a conversation</div>
              <h2 className="editorial-display mt-5 text-4xl leading-[1.05] text-foreground sm:text-5xl md:text-6xl">Have an idea worth building?</h2>
              <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">I'm interested in useful problems, interesting technical conversations and things worth building.</p>
            </div>
            <Button asChild size="lg" className="h-12 shrink-0 rounded-full bg-electric px-7 font-semibold text-background hover:bg-accent"><Link to="/contact">Get in touch <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

function ProjectArtwork({ index, title, compact = false }: { index: number; title: string; compact?: boolean }) {
  const VisualIcon = index === 0 ? ShieldCheck : index === 1 ? CalendarDays : Activity;
  return (
    <div className={"editorial-project-art relative isolate flex overflow-hidden " + (compact ? "min-h-[180px] rounded-xl sm:min-h-[205px]" : "min-h-[280px] sm:min-h-[350px]")} aria-hidden="true">
      <div className="editorial-art-grid absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="relative z-10 flex w-full flex-col justify-between p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Project study / visual motif</span>
          <span className="font-mono text-[10px] text-electric">0{index + 1}</span>
        </div>
        <div className="flex items-center justify-center py-5"><div className="editorial-project-symbol"><VisualIcon className={compact ? "h-10 w-10" : "h-14 w-14"} strokeWidth={1.1} /></div></div>
        <div className="flex items-end justify-between gap-4">
          <div className="max-w-[75%]"><div className="font-mono text-[9px] uppercase tracking-[0.2em] text-electric/80">CodeForge / Selected work</div><div className="mt-2 line-clamp-2 text-sm font-medium text-foreground sm:text-base">{title}</div></div>
          <div className="hidden font-mono text-[9px] text-muted-foreground sm:block">FIELD<br />NOTES</div>
        </div>
      </div>
    </div>
  );
}

function ArrowUpRightIcon() {
  return <ArrowDownRight className="h-4 w-4 -rotate-90" aria-hidden="true" />;
}

function SectionHeading({ eyebrow, title, description, cta }: {
  eyebrow: string;
  title: string;
  description?: string;
  cta?: { to: string; label: string };
}) {
  return (
    <div className="flex flex-col gap-5 border-b border-border/70 pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <div className="editorial-kicker text-electric">{eyebrow}</div>
        <h2 className="editorial-display mt-4 text-4xl leading-[1.05] text-foreground sm:text-5xl">{title}</h2>
        {description && <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">{description}</p>}
      </div>
      {cta && <Link to={cta.to} className="inline-flex shrink-0 items-center gap-2 pb-1 text-sm font-semibold text-electric transition-colors hover:text-accent">{cta.label} <ArrowRight className="h-4 w-4" /></Link>}
    </div>
  );
}
