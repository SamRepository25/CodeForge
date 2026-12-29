import { createServerFn } from "@tanstack/react-start";

export type PublicServiceState = "operational" | "degraded" | "outage" | "unknown" | "maintenance";
export type PublicServiceCheck = {
  id: "website" | "database" | "authentication";
  name: string;
  description: string;
  status: PublicServiceState;
  latencyMs: number | null;
};
export type PublicStatusSnapshot = {
  overall: PublicServiceState;
  checkedAt: string;
  checks: PublicServiceCheck[];
};

async function probe(
  url: string,
  init: RequestInit = {},
): Promise<{ ok: boolean; latencyMs: number | null }> {
  const startedAt = Date.now();
  try {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(6000),
    });
    return { ok: response.ok, latencyMs: Date.now() - startedAt };
  } catch {
    return { ok: false, latencyMs: null };
  }
}

export const getPublicStatus = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicStatusSnapshot> => {
    const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const publishableKey =
      process.env.SUPABASE_PUBLISHABLE_KEY ??
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    const [website, database, authentication, maintenanceSetting] = await Promise.all([
      probe("https://codeforgedev.vercel.app/"),
      supabaseUrl && serviceRoleKey
        ? probe(
            `${supabaseUrl}/rest/v1/site_settings?select=key&limit=1`,
            {
              headers: {
                apikey: serviceRoleKey,
                Authorization: `Bearer ${serviceRoleKey}`,
              },
            },
          )
        : Promise.resolve({ ok: false, latencyMs: null }),
      supabaseUrl && publishableKey
        ? probe(`${supabaseUrl}/auth/v1/health`, {
            headers: { apikey: publishableKey },
          })
        : Promise.resolve({ ok: false, latencyMs: null }),
      supabaseUrl && serviceRoleKey
        ? (async () => {
            try {
              const response = await fetch(
                supabaseUrl + "/rest/v1/site_settings?select=value&key=eq.site.maintenance_mode&limit=1",
                {
                  headers: {
                    apikey: serviceRoleKey,
                    Authorization: "Bearer " + serviceRoleKey,
                  },
                  cache: "no-store",
                  signal: AbortSignal.timeout(6000),
                },
              );
              if (!response.ok) return { enabled: false, known: false };
              const rows = (await response.json()) as Array<{ value?: string | null }>;
              return { enabled: rows[0]?.value === "true", known: true };
            } catch {
              return { enabled: false, known: false };
            }
          })()
        : Promise.resolve({ enabled: false, known: false }),
    ]);

    const checks: PublicServiceCheck[] = [
      {
        id: "website",
        name: "CodeForge website",
        description: "Public website delivery and application response",
        status: website.ok ? "operational" : "outage",
        latencyMs: website.latencyMs,
      },
      {
        id: "database",
        name: "Database",
        description: "Supabase data service connectivity",
        status: !supabaseUrl || !serviceRoleKey
          ? "unknown"
          : database.ok
            ? "operational"
            : "degraded",
        latencyMs: database.latencyMs,
      },
      {
        id: "authentication",
        name: "Authentication",
        description: "Supabase authentication service connectivity",
        status: !supabaseUrl || !publishableKey
          ? "unknown"
          : authentication.ok
            ? "operational"
            : "degraded",
        latencyMs: authentication.latencyMs,
      },
    ];

    const overall: PublicServiceState = maintenanceSetting.enabled
      ? "maintenance"
      : !maintenanceSetting.known
        ? "unknown"
        : checks.some((check) => check.status === "outage")
          ? "outage"
          : checks.some((check) => check.status === "degraded")
            ? "degraded"
            : checks.some((check) => check.status === "unknown")
              ? "unknown"
              : "operational";

    return { overall, checkedAt: new Date().toISOString(), checks };
  },
);
