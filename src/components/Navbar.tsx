import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, Menu, ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/projects", label: "Projects" },
  { to: "/about", label: "About" },
  { to: "/blogs", label: "Journal" },
  { to: "/contact", label: "Contact" },
] as const;

export function Navbar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); }, [pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4 sm:px-8 lg:px-10">
        <Link to="/" className="group flex shrink-0 items-center gap-3" onClick={() => setOpen(false)} aria-label="CodeForge home">
          <span className="grid h-9 w-9 place-items-center rounded-full border border-electric/30 text-electric transition-colors group-hover:bg-electric/10">
            <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-lg font-semibold tracking-tight text-foreground">CodeForge<span className="text-electric">.</span></span>
            <span className="mt-1.5 hidden text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground sm:block">Forge ideas into reality</span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {NAV.map((item) => {
            const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
            return (
              <Link key={item.to} to={item.to} aria-current={active ? "page" : undefined}
                className={"relative py-2 text-[13px] font-medium transition-colors after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-electric after:transition-transform hover:text-foreground hover:after:scale-x-100 " + (active ? "text-electric after:scale-x-100" : "text-muted-foreground")}>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          {user && <Link to="/dashboard" className="hidden items-center gap-2 rounded-full border border-border/80 px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-electric/50 hover:text-electric lg:inline-flex"><LayoutDashboard className="h-3.5 w-3.5" />Dashboard</Link>}
          <button type="button" className="grid h-10 w-10 place-items-center rounded-full border border-border/80 text-foreground transition-colors hover:border-electric/50 hover:text-electric md:hidden"
            onClick={() => setOpen((value) => !value)} aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open} aria-controls="mobile-primary-navigation">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-primary-navigation" aria-label="Mobile navigation" className="border-t border-border/60 bg-background px-5 py-3 sm:px-8 md:hidden">
          <div className="mx-auto max-w-7xl">
            {NAV.map((item, index) => {
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link key={item.to} to={item.to} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}
                  className={"flex min-h-12 items-center justify-between border-b border-border/50 text-sm font-medium " + (active ? "text-electric" : "text-muted-foreground hover:text-foreground")}>
                  <span>{item.label}</span><span className="font-mono text-[10px] text-muted-foreground">0{index + 1}</span>
                </Link>
              );
            })}
            {user && <Link to="/dashboard" onClick={() => setOpen(false)} className="flex min-h-12 items-center gap-2 pt-2 text-sm font-semibold text-electric"><LayoutDashboard className="h-4 w-4" />Dashboard</Link>}
          </div>
        </nav>
      )}
    </header>
  );
}
