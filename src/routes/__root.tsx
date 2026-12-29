import { MotionConfig } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  type ErrorComponentProps,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { reportClientIncident, reportNotFoundIncident } from "@/lib/error-diagnostics.functions";
import { Analytics } from "@vercel/analytics/react";
import appCss from "../styles.css?url";
import { AuthProvider } from "@/hooks/use-auth";
import { Toaster } from "@/components/ui/sonner";
import { EditModeProvider } from "@/contexts/EditModeContext";
import { MaintenanceGate } from "@/components/MaintenanceGate";

function NotFoundComponent() {
  const requestId = useRequestId();
  useEffect(() => {
    void reportNotFoundIncident({ data: {
      requestId,
      route: typeof window === "undefined" ? "/" : window.location.pathname,
    }}).catch(() => undefined);
  }, [requestId]);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass max-w-md rounded-2xl p-10 text-center">
        <h1 className="font-display text-7xl font-bold gradient-text">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <p className="mt-4 text-xs text-muted-foreground">Error Code: CFD-HTTP-404</p>
        <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">Request ID: {requestId}</p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-lg bg-gradient-to-r from-violet to-electric px-4 py-2 text-sm font-medium text-white"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

function useRequestId() {
  const [requestId] = useState(() => {
    try { return globalThis.crypto.randomUUID(); } catch { return `cfd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`; }
  });
  return requestId;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const requestId = useRequestId();
  useEffect(() => {
    console.error("[CodeForge] client route error", { requestId, error });
    void reportClientIncident({ data: {
      requestId,
      route: typeof window === "undefined" ? "/" : window.location.pathname,
      name: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : "Unknown client error",
      stack: error instanceof Error ? error.stack ?? "" : "",
      userAgent: typeof navigator === "undefined" ? "" : navigator.userAgent,
    }}).catch(() => undefined);
  }, [error, requestId]);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass max-w-md rounded-2xl p-10 text-center">
        <h1 className="font-display text-7xl font-bold gradient-text">500</h1>
        <h2 className="mt-4 text-xl font-semibold">Something went wrong</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          An unexpected error occurred. Please try again.
        </p>
        <p className="mt-4 text-xs text-muted-foreground">Error Code: CFD-CLIENT-500</p>
        <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">Request ID: {requestId}</p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-lg bg-gradient-to-r from-violet to-electric px-4 py-2 text-sm font-medium text-white"
          >
            Try again
          </button>
          <a href="/" className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CodeForge — Developer Portfolio & Technical Blog" },
      {
        name: "description",
        content: "Projects, experiments, technical notes, and things worth building.",
      },
      { name: "author", content: "CodeForge" },
      { name: "robots", content: "index, follow" },
      { name: "google-site-verification", content: "sFLRCk3MJq9XdOJgpua8QuF8PL2R_cOKq4VJp7WfYas" },
      { property: "og:site_name", content: "CodeForge" },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "en_US" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0b0b14" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600&display=swap" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/codeforge-logo.webp?v=1", type: "image/webp", sizes: "96x96" },
      { rel: "shortcut icon", href: "/codeforge-logo.webp?v=1", type: "image/webp" },
      { rel: "apple-touch-icon", href: "/codeforge-logo.webp?v=1", type: "image/webp" },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "CodeForge",
          url: "https://codeforgedev.vercel.app",
          potentialAction: {
            "@type": "SearchAction",
            target: "https://codeforgedev.vercel.app/blogs?q={search_term_string}",
          },
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <EditModeProvider>
          <MaintenanceGate>
            <MotionConfig reducedMotion="user">
              <Outlet />
            </MotionConfig>
          </MaintenanceGate>
          <Toaster richColors theme="dark" />
          <Analytics />
        </EditModeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
