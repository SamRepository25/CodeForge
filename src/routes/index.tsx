import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Code2, Cpu, Github, GraduationCap, Layers, Linkedin, Network, Rocket, ShieldCheck, Sparkles } from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useEditMode } from "@/contexts/EditModeContext";
import { EditableText } from "@/components/edit/EditableText";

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


function Home() {
  const qc = useQueryClient();
  const { editMode } = useEditMode();

  const featuredProjects = useQuery({
    queryKey: ["projects", "featured"],
    queryFn: async () => {
      const { data, error } = await supabase.from("projects").select("*").order("order_index");
      if (error) throw error;

      // Keep these three projects at the front of the homepage, regardless of
      // their database order or featured flag. Other featured projects follow.
      const priority = (project: { title?: string | null; slug?: string | null }) => {
        const title = (project.title ?? "").toLowerCase();
        const slug = (project.slug ?? "").toLowerCase();
        if (slug.includes("vulnerability") || (title.includes("vulnerability") && title.includes("assessment"))) return 0;
        if (slug.includes("adaptive-learning") || title.includes("adaptive learning schedule planner")) return 1;
        if (slug.includes("linux-system-monitor") || title === "linux system monitor") return 2;
        return 99;
      };

      const prioritized = (data ?? [])
        .filter((project) => priority(project) < 99)
        .sort((a, b) => priority(a) - priority(b));

      // The homepage's Selected Work section should show exactly these three projects.
      return prioritized;
    },
  });

  const settings = useQuery({
    queryKey: ["site_settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("key,value");
      if (error) throw error;
      const map: Record<string, string> = {};
      (data ?? []).forEach((r) => { map[r.key] = r.value ?? ""; });
      return map;
    },
  });

  const saveSetting = async (key: string, value: string) => {
    await supabase.from("site_settings").upsert({ key, value, updated_at: new Date().toISOString() });
    qc.invalidateQueries({ queryKey: ["site_settings"] });
  };

  const s = settings.data ?? {};
  // Normalize the previous default hero copy even when it is still saved in site_settings.
  const heroTitle = (s.hero_title ?? "Build, learn and share.").replace(
    "Build, learn, and share.",
    "Build, learn and share.",
  );

  const posts = useQuery({
    queryKey: ["posts", "featured"],
    queryFn: async () => {
      const { data, error } = await supabase.from("posts").select("id,slug,title,excerpt,cover_image,category,reading_time,created_at").eq("published", true).order("created_at", { ascending: false }).limit(3);
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <SiteLayout>
      <section className="relative isolate overflow-hidden pt-16 pb-20 md:pt-20 md:pb-24">
        <div className="absolute inset-0 grid-bg" aria-hidden />
        <div className="cyber-doodle-layer" aria-hidden="true">
          <svg viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" focusable="false">
            <g className="doodle-line doodle-faint">
              <path d="M0 150 H118 Q142 150 142 174 V222 H205 M0 560 H88 Q112 560 112 536 V490 H172" />
              <path d="M1440 128 H1320 Q1296 128 1296 152 V198 H1235 M1440 570 H1350 Q1326 570 1326 546 V500 H1268" />
              <path d="M190 0 V86 Q190 110 214 110 H272 M1215 0 V78 Q1215 102 1191 102 H1130" />
              <path d="M310 650 H370 Q394 650 394 626 V602 M1090 720 V656 Q1090 632 1066 632 H1010" />
              <path d="M142 222 l8 -8 m-8 8 l8 8 M1296 198 l-8 -8 m8 8 l-8 8 M112 536 l8 -8 m-8 8 l8 8 M1326 546 l-8 -8 m8 8 l-8 8" />
              <circle cx="142" cy="174" r="3" /><circle cx="1296" cy="152" r="3" />
              <circle cx="112" cy="536" r="3" /><circle cx="1326" cy="546" r="3" />
              <circle cx="214" cy="110" r="3" /><circle cx="1191" cy="102" r="3" />
            </g>
            <g className="doodle-line" transform="translate(92 286)">
              <path d="M0 -42 L34 -29 V-2 C34 22 18 38 0 48 C-18 38 -34 22 -34 -2 V-29 Z" />
              <path d="M-15 0 l10 10 21 -23" />
              <path className="doodle-faint" d="M-50 -54 L-62 -54 L-62 54 L-50 54 M50 -54 L62 -54 L62 54 L50 54" />
            </g>
            <g className="doodle-line doodle-mobile-hide" transform="translate(1320 300)">
              <rect x="-34" y="-27" width="68" height="54" rx="7" />
              <path d="M-34 -10 H34 M-19 -18 h3 M-9 -18 h3 M-15 2 l-8 7 8 7 M2 2 l8 7 -8 7 M-2 22 h18" />
              <path className="doodle-faint" d="M-52 -43 h-10 v86 h10 M52 -43 h10 v86 h-10" />
            </g>
            <g className="doodle-line doodle-mobile-hide" transform="translate(1170 525)">
              <rect x="-27" y="-19" width="54" height="42" rx="6" />
              <path d="M-16 -19 v-10 a16 16 0 0 1 32 0 v10 M0 -2 v11 M-5 -2 a5 5 0 1 0 10 0 a5 5 0 0 0 -10 0" />
            </g>
            <g className="doodle-line doodle-faint" transform="translate(270 560)">
              <path d="M0 28 C-35 28 -42 1 -35 -20 C-28 -42 2 -48 22 -32 C40 -18 39 11 20 25 M-13 15 C-28 5 -22 -17 -8 -22 C7 -28 22 -15 18 1 C15 13 7 17 0 16 M-1 3 C-4 -5 3 -11 9 -7 C14 -3 10 5 6 8" />
            </g>
            <g className="doodle-line doodle-mobile-hide" transform="translate(1050 130)">
              <path d="M-42 0 H-12 M12 0 H42 M0 -42 V-12 M0 12 V42" />
              <circle r="12" /><circle r="3" />
              <path d="M-30 -30 l10 10 M30 -30 L20 -20 M-30 30 l10 -10 M30 30 L20 20" />
            </g>
            <g className="doodle-label">
              <text x="34" y="118">[ SECURE BY DESIGN ]</text>
              <text x="1160" y="78">0x01 / NETWORK</text>
              <text x="116" y="640">AUTH :: VERIFIED</text>
              <text x="1190" y="630">SYS_READY //</text>
              <text x="430" y="78" className="doodle-mobile-hide">010010 / 101101 / 001011</text>
            </g>
            <g className="doodle-line doodle-faint">
              <path d="M420 170 h38 v-18 h26 M980 430 h-34 v18 h-28 M620 620 v-24 h30" />
              <circle cx="484" cy="152" r="2.5" /><circle cx="918" cy="448" r="2.5" /><circle cx="650" cy="596" r="2.5" />
              <path d="M520 100 l6 -6 6 6 -6 6 Z M900 600 l6 -6 6 6 -6 6 Z M360 390 l5 -5 5 5 -5 5 Z" />
            </g>
          </svg>
        </div>
        <div className="relative mx-auto max-w-7xl px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="mx-auto max-w-6xl text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-electric/20 bg-electric/[0.07] px-4 py-2 text-xs font-medium text-foreground shadow-lg shadow-black/10 backdrop-blur-xl">
              <Sparkles className="h-3.5 w-3.5 text-electric" />
              <span className="text-muted-foreground">CSE Student • Developer • Builder</span>
            </div>
            <h1 className="mt-7 max-w-4xl font-display text-5xl font-bold leading-[1.04] tracking-tight sm:text-6xl md:text-7xl lg:text-8xl">
              {editMode ? (
                <EditableText value={heroTitle} onSave={(v) => saveSetting("hero_title", v)} as="span" className="font-display text-5xl font-bold leading-[1.04] tracking-tight sm:text-6xl md:text-7xl lg:text-8xl" />
              ) : (() => {
                const title = heroTitle;
                const spaceIdx = title.indexOf(" ");
                const first = spaceIdx === -1 ? title : title.slice(0, spaceIdx);
                const rest = spaceIdx === -1 ? "" : title.slice(spaceIdx);
                return <><span className="gradient-text">{first}</span>{rest}</>;
              })()}
            </h1>
            <p className="mx-auto mt-7 max-w-3xl text-balance text-base leading-8 text-muted-foreground sm:text-lg md:text-xl">
              <EditableText value={s.hero_description ?? "A personal space for projects, experiments, technical notes, and the things I'm learning along the way."} onSave={(v) => saveSetting("hero_description", v)} as="span" multiline />
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-start gap-3">
              <Button asChild size="lg" className="rounded-xl bg-gradient-to-r from-electric to-accent text-white shadow-lg shadow-electric/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-electric/25">
                <Link to="/projects">See what I've built <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-xl"><Link to="/about">A little about me</Link></Button>
            </div>
            <div className="mt-10 flex max-w-3xl flex-wrap items-center justify-start gap-x-7 gap-y-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><Code2 className="h-3.5 w-3.5 text-electric" />Software development</span><span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-electric" />Cybersecurity</span><span className="inline-flex items-center gap-1.5"><Network className="h-3.5 w-3.5 text-electric" />Networking</span><span className="inline-flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5 text-electric" />Always learning</span>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mx-auto mt-16 grid max-w-5xl gap-4 md:mt-20 md:grid-cols-3">
            {[
              { title: "Build", text: "Useful projects that solve a real problem or teach me something new.", icon: Code2 },
              { title: "Learn", text: "Python, networking, cybersecurity, and the fundamentals behind the tools I use.", icon: Layers },
              { title: "Share", text: "Technical notes and practical write-ups from things I've actually worked through.", icon: BookOpen },
            ].map((item) => (
              <div key={item.title} className="glass group rounded-2xl p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-electric/25 hover:bg-white/[0.06] hover:shadow-xl hover:shadow-black/10">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-electric/15 bg-electric/10 transition-colors group-hover:bg-electric/15"><item.icon className="h-5 w-5 text-electric" /></div>
                <h2 className="mt-4 font-display text-lg font-semibold">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.text}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 md:py-20">
        <SectionHeading eyebrow="Selected work" title="Projects I'm proud of" cta={{ to: "/projects", label: "All projects" }} />
        <div className="mt-8 grid gap-5 md:mt-10 md:grid-cols-3">
          {(featuredProjects.data ?? []).map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="group glass relative flex h-full flex-col overflow-hidden rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:border-electric/25 hover:shadow-xl hover:shadow-electric/10">
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-electric to-transparent opacity-40" />
              <div className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{p.category}</div>
              <h3 className="font-display text-xl font-semibold">{p.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{p.description}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">{(p.tags ?? []).map((t: string) => <span key={t} className="rounded-md border border-border/60 px-2 py-0.5 text-[10px] font-mono text-muted-foreground">{t}</span>)}</div>
              <Link to="/projects" className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-electric group-hover:gap-2">View project <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></Link>
            </motion.div>
          ))}
          {featuredProjects.isLoading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="glass h-56 rounded-2xl animate-pulse" />)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20">
        <SectionHeading eyebrow="Writing" title="Notes from the journey" cta={{ to: "/blogs", label: "Read all posts" }} />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {posts.data && posts.data.length > 0 ? posts.data.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="glass group rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:border-electric/25 hover:shadow-xl hover:shadow-electric/10">
              <div className="text-[10px] uppercase tracking-wider text-electric">{p.category ?? "Article"}</div>
              <h3 className="mt-2 font-display text-lg font-semibold"><Link to="/blogs/$slug" params={{ slug: p.slug }} className="hover:gradient-text">{p.title}</Link></h3>
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{p.excerpt}</p>
              <div className="mt-4 text-xs text-muted-foreground">{p.reading_time} min read</div>
            </motion.div>
          )) : <div className="glass md:col-span-3 rounded-2xl p-10 text-center text-sm text-muted-foreground">No published posts yet.</div>}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20">
        <SectionHeading eyebrow="Tools I use" title="A stack built around learning" />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { title: "Web", icon: Layers, items: ["React", "TypeScript", "Tailwind CSS", "TanStack Router", "Framer Motion"] },
            { title: "Backend & Data", icon: Code2, items: ["Python", "Flask", "Supabase", "PostgreSQL", "REST APIs"] },
            { title: "Developer Tools", icon: Cpu, items: ["Git", "GitHub", "VS Code", "Linux", "Vercel"] },
          ].map((g) => (
            <div key={g.title} className="glass gradient-border rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-1">
              <div className="flex items-center gap-2"><g.icon className="h-4 w-4 text-electric" /><h3 className="font-display text-base font-semibold">{g.title}</h3></div>
              <ul className="mt-4 flex flex-wrap gap-2">{g.items.map((it) => <li key={it} className="rounded-md bg-white/5 px-2.5 py-1 text-xs font-mono">{it}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="glass-strong gradient-border relative overflow-hidden rounded-3xl p-8 text-center shadow-2xl shadow-electric/10 sm:p-10 md:p-16">
          <div className="absolute -top-32 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-violet/30 blur-[120px]" aria-hidden />
          <div className="relative">
            <Rocket className="mx-auto mb-4 h-8 w-8 text-electric" />
            <h2 className="font-display text-3xl font-bold md:text-5xl">Have a project in mind?</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">I'm interested in useful problems, interesting technical conversations, and things worth building.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="rounded-xl bg-gradient-to-r from-electric to-accent text-white"><Link to="/contact">Get in touch</Link></Button>
              <Button asChild size="lg" variant="outline" className="rounded-xl"><a href="https://github.com/SamRepository25" target="_blank" rel="noreferrer"><Github className="mr-1.5 h-4 w-4" />GitHub</a></Button>
              <Button asChild size="lg" variant="outline" className="rounded-xl"><a href="https://linkedin.com/in/simakahmed" target="_blank" rel="noreferrer"><Linkedin className="mr-1.5 h-4 w-4" />LinkedIn</a></Button>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

function SectionHeading({ eyebrow, title, cta }: { eyebrow: string; title: string; cta?: { to: string; label: string } }) {
  return <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="text-xs uppercase tracking-[0.18em] text-electric">{eyebrow}</div><h2 className="mt-2 font-display text-3xl font-bold tracking-tight md:text-4xl">{title}</h2></div>{cta && <Link to={cta.to} className="group inline-flex items-center gap-1 rounded-lg border border-border/60 bg-white/5 px-3 py-1.5 text-sm hover:border-electric/40">{cta.label} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></Link>}</div>;
}
