import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X, LayoutDashboard, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/projects", label: "Projects" },
  { to: "/blogs", label: "Blogs" },
  { to: "/contact", label: "Contact" },
] as const;

export function Navbar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full px-4 pt-3">
      <div className="mx-auto max-w-7xl">
        <nav className="glass-strong flex items-center justify-between rounded-2xl border border-emerald-400/10 px-4 py-3 shadow-xl shadow-black/10 md:px-5">
          <Link to="/" className="group flex min-w-0 items-center gap-3" onClick={() => setOpen(false)}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-electric/20 bg-electric/10 text-electric transition-colors group-hover:bg-electric/15">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display text-base font-bold tracking-tight text-foreground">CodeForge</span>
              <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.22em] text-muted-foreground">Forge ideas into reality</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1 rounded-xl border border-border/60 bg-black/10 p-1 md:flex">
            {NAV.map((item) => {
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
                    active
                      ? "bg-electric/10 text-electric"
                      : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <Button asChild size="sm" className="hidden rounded-xl bg-electric px-3 text-background shadow-lg shadow-electric/10 hover:bg-electric/90 md:inline-flex">
                <Link to="/dashboard"><LayoutDashboard className="mr-1.5 h-4 w-4" />Dashboard</Link>
              </Button>
            )}
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-xl border border-border/70 text-muted-foreground transition hover:border-electric/30 hover:text-electric md:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={open}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        {open && (
          <div className="glass-strong mt-2 space-y-1 rounded-2xl border border-electric/10 p-3 shadow-xl shadow-black/20 md:hidden">
            {NAV.map((item) => {
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`block rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                    active ? "bg-electric/10 text-electric" : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
                  }`}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              );
            })}
            {user && (
              <Link to="/dashboard" className="block rounded-xl px-3 py-3 text-sm font-medium text-electric hover:bg-electric/10" onClick={() => setOpen(false)}>
                Dashboard
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
