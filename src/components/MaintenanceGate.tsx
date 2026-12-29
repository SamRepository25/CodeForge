import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const MAINTENANCE_SETTING_KEY = "site.maintenance_mode";

function isAdminOrAuthPath(pathname: string) {
  return /^\/(?:status|auth|mfa-setup|mfa-verify|forgot-password|reset-password|dashboard|admin)(?:\/|$)/.test(
    pathname,
  );
}

export function MaintenanceGate({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const bypass = isAdminOrAuthPath(pathname);
  const maintenance = useQuery({
    queryKey: ["site-maintenance-mode"],
    enabled: !bypass,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", MAINTENANCE_SETTING_KEY)
        .maybeSingle();
      if (error) throw error;
      return data?.value === "true";
    },
    refetchInterval: 15_000,
    retry: 1,
  });

  // Keep the existing site available while the maintenance setting is checked.
  // Admin and authentication routes continue to bypass the maintenance screen.
  if (bypass || maintenance.isError || maintenance.isLoading || !maintenance.data) {
    return children;
  }

  return (
    <main className="maintenance-screen relative isolate flex min-h-screen items-center justify-center overflow-hidden px-5 py-12 text-white sm:px-8">
      <style>{`
        .maintenance-screen {
          background:
            radial-gradient(ellipse at 16% 18%, rgba(117, 237, 112, .10), transparent 34%),
            radial-gradient(ellipse at 88% 82%, rgba(96, 255, 95, .055), transparent 32%),
            #080b08;
        }
        .maintenance-screen::before {
          position: absolute;
          inset: 0;
          z-index: -1;
          background-image:
            linear-gradient(rgba(183, 252, 120, .045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(183, 252, 120, .045) 1px, transparent 1px);
          background-size: 44px 44px;
          content: "";
          mask-image: radial-gradient(ellipse at center, black 12%, transparent 78%);
        }
        .maintenance-orbit {
          animation: maintenance-orbit 16s linear infinite;
          transform-origin: center;
        }
        .maintenance-pulse {
          animation: maintenance-pulse 2.6s ease-in-out infinite;
        }
        @keyframes maintenance-orbit {
          to { transform: rotate(360deg); }
        }
        @keyframes maintenance-pulse {
          0%, 100% { opacity: .55; transform: scale(.92); }
          50% { opacity: 1; transform: scale(1.08); }
        }
        @media (prefers-reduced-motion: reduce) {
          .maintenance-orbit, .maintenance-pulse { animation: none; }
        }
      `}</style>

      <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[min(78vw,720px)] w-[min(78vw,720px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#75ed70]/[0.10]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[min(58vw,520px)] w-[min(58vw,520px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#b7fc78]/[0.08]" />

      <section className="w-full max-w-[700px]">
        <div className="relative overflow-hidden rounded-[18px] border border-[#bed6b8]/[0.16] bg-[linear-gradient(145deg,rgba(18,25,19,0.88),rgba(8,12,9,0.94))] px-6 py-10 text-center shadow-[0_28px_100px_rgba(0,0,0,0.48)] backdrop-blur-2xl sm:px-12 sm:py-14">
          <div className="pointer-events-none absolute inset-x-[22%] top-0 h-px bg-gradient-to-r from-transparent via-[#75ed70]/85 to-transparent" />

          <div className="relative mx-auto mb-7 flex h-[104px] w-[104px] items-center justify-center">
            <div className="maintenance-orbit absolute inset-0 rounded-full border border-[#75ed70]/25 border-t-[#75ed70]" />
            <div className="absolute inset-[9px] rounded-full border border-[#b7fc78]/[0.13]" />
            <img
              src="/codeforge-logo.webp"
              alt="CodeForge official logo"
              className="relative h-[4.375rem] w-[4.375rem] rounded-2xl object-contain shadow-[0_0_42px_rgba(96,255,95,0.13)]"
            />
            <span className="maintenance-pulse absolute -right-1 top-3 h-2.5 w-2.5 rounded-full bg-[#75ed70] shadow-[0_0_14px_rgba(117,237,112,0.8)]" />
          </div>

          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#75ed70]/[0.22] bg-[#60ff5f]/[0.055] px-3.5 py-1.5">
            <span className="relative flex h-2 w-2">
              <span className="maintenance-pulse absolute inline-flex h-full w-full rounded-full bg-[#75ed70] opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#75ed70]" />
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.19em] text-[#b7fc78] sm:text-[11px]">
              Maintenance in progress
            </span>
          </div>

          <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-[#9aa69a]">
            CodeForge / System status
          </p>
          <h1 className="mx-auto max-w-xl font-display text-3xl font-semibold leading-[1.08] tracking-tight text-[#e9eee7] sm:text-[3.375rem]">
            We’ll be <span className="text-[#75ed70]">back shortly.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-[#c9d5c6]/80 sm:text-base">
            We’re making a few improvements behind the scenes. CodeForge is temporarily unavailable
            while this work is underway. Please check back soon — thanks for your patience.
          </p>

          <div className="mx-auto mt-8 flex w-fit items-center gap-3 rounded-xl border border-[#bed6b8]/[0.13] bg-white/[0.035] px-4 py-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#75ed70]/[0.16] bg-[#60ff5f]/[0.075] text-[#b7fc78]">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="text-left">
              <p className="text-xs font-semibold text-[#e9eee7]">A little maintenance, a better experience</p>
              <p className="mt-0.5 text-[11px] text-[#9aa69a]">Your work and data remain safe.</p>
            </div>
          </div>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="/status"
              className="inline-flex items-center gap-2 rounded-lg border border-[#75ed70]/45 bg-[#60ff5f]/[0.12] px-4 py-2.5 text-[13px] font-semibold text-[#d5f4cc] transition hover:-translate-y-px hover:border-[#75ed70]/70 hover:bg-[#60ff5f]/[0.18] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#75ed70]"
            >
              View system status <span aria-hidden="true">↗</span>
            </a>
            <a
              href="/"
              className="inline-flex items-center gap-2 rounded-lg border border-[#bed6b8]/[0.16] bg-white/[0.025] px-4 py-2.5 text-[13px] font-semibold text-[#c9d5c6] transition hover:border-[#bed6b8]/30 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#75ed70]"
            >
              Return to CodeForge <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="mt-9 border-t border-[#bed6b8]/[0.12] pt-5">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#7f8c7e]">
              CodeForge · Cloud · Systems · Security
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
