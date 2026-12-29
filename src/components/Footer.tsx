import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Github, Linkedin, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932L18.901 1.153Zm-1.29 19.5h2.039L6.486 3.24H4.298L17.61 20.653Z" />
    </svg>
  );
}

export function Footer() {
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

  const xUrl = settings.data?.twitter_url?.trim() || "https://x.com/codeforgedev";

  return (
    <footer className="border-t border-border/70">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">
        <div className="grid gap-10 md:grid-cols-[1.4fr_0.7fr_0.7fr] md:gap-16">
          <div>
            <Link to="/" className="inline-flex items-center gap-3">
              <img src="/codeforge-logo.webp" alt="CodeForgeDev" className="h-9 w-9 shrink-0 object-contain" width={36} height={36} />
              <span className="font-display text-xl font-semibold tracking-tight text-foreground" style={{ fontFamily: '"Space Grotesk", ui-sans-serif, sans-serif', fontWeight: 600, letterSpacing: "-0.035em" }}>CodeForgeDev<span className="text-electric">.</span></span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-7 text-muted-foreground">A personal space for projects, technical notes, experiments and things worth building.</p>
            <div className="mt-6 flex items-center gap-2">
              {[
                { icon: Github, href: "https://github.com/SamRepository25", label: "GitHub" },
                { icon: Linkedin, href: "https://linkedin.com/in/simakahmed", label: "LinkedIn" },
                { icon: XLogo, href: xUrl, label: "X" },
                { icon: Mail, href: "mailto:simakahmed@outlook.com", label: "Email" },
              ].map(({ icon: Icon, href, label }) => (
                <a key={label} href={href} target={href.startsWith("mailto:") ? undefined : "_blank"}
                  rel={href.startsWith("mailto:") ? undefined : "noreferrer"} aria-label={label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-border/80 text-muted-foreground transition-colors hover:border-electric/50 hover:text-electric">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-foreground">Explore</h2>
            <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
              <li><Link to="/" className="transition-colors hover:text-electric">Home</Link></li>
              <li><Link to="/projects" className="transition-colors hover:text-electric">Projects</Link></li>
              <li><Link to="/blogs" className="transition-colors hover:text-electric">Journal</Link></li>
              <li><Link to="/about" className="transition-colors hover:text-electric">About</Link></li>
              <li><Link to="/contact" className="transition-colors hover:text-electric">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-foreground">Information</h2>
            <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
              <li><Link to="/privacy-policy" className="transition-colors hover:text-electric">Privacy Policy</Link></li>
              <li><Link to="/terms" className="transition-colors hover:text-electric">Terms & Conditions</Link></li>
              <li><Link to="/status" className="transition-colors hover:text-electric">System Status</Link></li>
            </ul>
            <p className="mt-8 text-xs leading-6 text-muted-foreground">Built with curiosity, care and a willingness to keep learning.</p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>CodeForgeDev © {new Date().getFullYear()} — All Rights Reserved.</span>
        </div>
      </div>
    </footer>
  );
}
