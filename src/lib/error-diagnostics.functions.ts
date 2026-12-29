import { createServerFn } from "@tanstack/react-start";
import { randomUUID } from "node:crypto";

type DiagnosticJson = string | number | boolean | null | DiagnosticJson[] | { [key: string]: DiagnosticJson };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ERROR_CODE_PATTERN = /^CFD-[A-Z0-9-]{3,48}$/;

function text(value: unknown, max: number, fallback = "") {
  return typeof value === "string" ? value.slice(0, max) : fallback;
}

function safeRoute(value: unknown) {
  const route = text(value, 512, "/").split("?")[0].split("#")[0];
  return route.startsWith("/") ? route : "/";
}

function serviceConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Incident storage is unavailable.");
  return { url: url.replace(/\/$/, ""), key };
}

async function insertIncident(input: {
  requestId: string;
  errorCode: string;
  status: number;
  route: string;
  method: string;
  source: "server" | "client" | "router" | "api" | "database" | "auth" | "platform";
  summary: string;
  details: { [key: string]: DiagnosticJson };
}) {
  const { url, key } = serviceConfig();
  const response = await fetch(`${url}/rest/v1/error_incidents`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      request_id: input.requestId,
      error_code: input.errorCode,
      http_status: input.status,
      route: input.route,
      method: input.method,
      source: input.source,
      severity: input.status >= 500 ? "critical" : "error",
      summary: input.summary.slice(0, 240),
      diagnostic_details: input.details,
      deployment_id: process.env.VERCEL_DEPLOYMENT_ID ?? null,
    }),
  });
  if (!response.ok) {
    const responseText = await response.text().catch(() => "");
    throw new Error(`Incident insert failed (${response.status}): ${responseText.slice(0, 300)}`);
  }
}

export async function recordServerIncident(input: {
  requestId: string;
  errorCode: string;
  status: number;
  route: string;
  method: string;
  summary: string;
  details?: { [key: string]: DiagnosticJson };
}) {
  try {
    await insertIncident({
      ...input,
      route: safeRoute(input.route),
      method: /^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$/.test(input.method) ? input.method : "OTHER",
      source: "server",
      summary: text(input.summary, 240, "Unhandled server error"),
      details: input.details ?? {},
    });
  } catch (error) {
    console.error("[CodeForge diagnostics] incident persistence failed", {
      requestId: input.requestId,
      error: error instanceof Error ? error.message : "Unknown persistence error",
    });
  }
}

function validateClientIncident(data: unknown) {
  if (!data || typeof data !== "object") throw new Error("Invalid error report.");
  const value = data as Record<string, unknown>;
  const requestId = text(value.requestId, 64);
  if (!UUID_PATTERN.test(requestId)) throw new Error("Invalid request identifier.");
  return {
    requestId,
    route: safeRoute(value.route),
    name: text(value.name, 120, "Error"),
    message: text(value.message, 500, "Client application error"),
    stack: text(value.stack, 8000),
    userAgent: text(value.userAgent, 400),
  };
}

export const reportNotFoundIncident = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    if (!data || typeof data !== "object") throw new Error("Invalid not-found report.");
    const value = data as Record<string, unknown>;
    const requestId = text(value.requestId, 64);
    if (!UUID_PATTERN.test(requestId)) throw new Error("Invalid request identifier.");
    return { requestId, route: safeRoute(value.route) };
  })
  .handler(async ({ data }) => {
    await insertIncident({
      requestId: data.requestId,
      errorCode: "CFD-HTTP-404",
      status: 404,
      route: data.route,
      method: "GET",
      source: "router",
      summary: "Requested page was not found",
      details: { kind: "not_found" },
    }).catch((error) => {
      console.error("[CodeForge diagnostics] not-found incident persistence failed", {
        requestId: data.requestId,
        error: error instanceof Error ? error.message : "Unknown persistence error",
      });
    });
    return { accepted: true };
  });

export const reportClientIncident = createServerFn({ method: "POST" })
  .inputValidator(validateClientIncident)
  .handler(async ({ data }) => {
    await insertIncident({
      requestId: data.requestId,
      errorCode: "CFD-CLIENT-500",
      status: 500,
      route: data.route,
      method: "GET",
      source: "client",
      summary: "Client-side application error",
      details: {
        name: data.name,
        message: data.message,
        stack: data.stack,
        userAgent: data.userAgent,
      },
    }).catch((error) => {
      console.error("[CodeForge diagnostics] client incident persistence failed", {
        requestId: data.requestId,
        error: error instanceof Error ? error.message : "Unknown persistence error",
      });
    });
    return { accepted: true };
  });

function validateLookup(data: unknown) {
  if (!data || typeof data !== "object") throw new Error("Invalid diagnostics request.");
  const value = data as Record<string, unknown>;
  const accessToken = text(value.accessToken, 4096);
  const requestId = text(value.requestId, 64);
  const errorCode = text(value.errorCode, 64);
  if (!accessToken) throw new Error("Administrator authentication required.");
  if (requestId && !UUID_PATTERN.test(requestId)) throw new Error("Invalid request ID.");
  if (errorCode && !ERROR_CODE_PATTERN.test(errorCode)) throw new Error("Invalid error code.");
  if (!requestId && !errorCode) throw new Error("Enter a Request ID or Error Code.");
  return { accessToken, requestId, errorCode };
}

export const lookupErrorIncidents = createServerFn({ method: "POST" })
  .inputValidator(validateLookup)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(data.accessToken);
    if (authError || !authData.user) throw new Error("Administrator authentication required.");

    const { data: claimsData, error: claimsError } = await supabaseAdmin.auth.getClaims(data.accessToken);
    if (claimsError || claimsData?.claims?.aal !== "aal2") {
      throw new Error("Multi-factor verification required.");
    }

    const { data: role, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", authData.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError || !role) throw new Error("Administrator access required.");

    const { url, key } = serviceConfig();
    const params = new URLSearchParams({
      select: "request_id,error_code,http_status,route,method,source,severity,summary,diagnostic_details,deployment_id,created_at",
      order: "created_at.desc",
      limit: "100",
    });
    if (data.requestId) params.set("request_id", `eq.${data.requestId}`);
    if (data.errorCode) params.set("error_code", `eq.${data.errorCode}`);

    const response = await fetch(`${url}/rest/v1/error_incidents?${params}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!response.ok) throw new Error("Unable to retrieve incident records.");
    return (await response.json()) as Array<{
      request_id: string;
      error_code: string;
      http_status: number;
      route: string;
      method: string;
      source: string;
      severity: string;
      summary: string;
      diagnostic_details: { [key: string]: DiagnosticJson };
      deployment_id: string | null;
      created_at: string;
    }>;
  });


function validateMonitoringQuery(data: unknown) {
  if (!data || typeof data !== "object") throw new Error("Invalid monitoring request.");
  const value = data as Record<string, unknown>;
  const accessToken = text(value.accessToken, 4096);
  if (!accessToken) throw new Error("Administrator authentication required.");
  const page = Math.max(1, Math.min(10000, Number(value.page) || 1));
  const pageSize = Math.max(10, Math.min(100, Number(value.pageSize) || 25));
  const search = text(value.search, 160).trim();
  const severity = text(value.severity, 24).trim().toLowerCase();
  const source = text(value.source, 24).trim().toLowerCase();
  const since = text(value.since, 40).trim();
  return { accessToken, page, pageSize, search, severity, source, since };
}

export const getErrorMonitoringData = createServerFn({ method: "POST" })
  .inputValidator(validateMonitoringQuery)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(data.accessToken);
    if (authError || !authData.user) throw new Error("Administrator authentication required.");
    const { data: claimsData, error: claimsError } = await supabaseAdmin.auth.getClaims(data.accessToken);
    if (claimsError || claimsData?.claims?.aal !== "aal2") throw new Error("Multi-factor verification required.");
    const { data: role, error: roleError } = await supabaseAdmin.from("user_roles").select("role")
      .eq("user_id", authData.user.id).eq("role", "admin").maybeSingle();
    if (roleError || !role) throw new Error("Administrator access required.");

    const { url, key } = serviceConfig();
    const headers = { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact" };
    const params = new URLSearchParams({
      select: "request_id,error_code,http_status,route,method,source,severity,summary,diagnostic_details,deployment_id,created_at",
      order: "created_at.desc",
      limit: String(data.pageSize),
      offset: String((data.page - 1) * data.pageSize),
    });
    if (data.search) {
      const safe = data.search.replace(/[,*()]/g, " ").slice(0, 120);
      // request_id is UUID: PostgreSQL does not support ILIKE directly on uuid.
      // Match valid UUID searches exactly and keep text search on text columns.
      if (UUID_PATTERN.test(safe)) {
        params.set("request_id", `eq.${safe}`);
      } else {
        params.set("or", `(error_code.ilike.*${safe}*,route.ilike.*${safe}*,summary.ilike.*${safe}*)`);
      }
    }
    if (data.severity && data.severity !== "all") params.set("severity", `eq.${data.severity}`);
    if (data.source && data.source !== "all") params.set("source", `eq.${data.source}`);
    if (data.since) params.set("created_at", `gte.${data.since}`);

    const response = await fetch(`${url}/rest/v1/error_incidents?${params}`, { headers });
    if (!response.ok) throw new Error("Unable to retrieve incident records.");
    const incidents = await response.json();
    const range = response.headers.get("content-range") ?? "*/0";
    const total = Number(range.split("/")[1] ?? 0) || 0;

    const count = async (filter?: string) => {
      const countParams = new URLSearchParams({ select: "request_id", limit: "1" });
      if (filter) {
        const [column, operator, value] = filter.split("|");
        countParams.set(column, `${operator}.${value}`);
      }
      const result = await fetch(`${url}/rest/v1/error_incidents?${countParams}`, {
        method: "HEAD",
        headers: { ...headers, Prefer: "count=exact" },
      });
      if (!result.ok) return null;
      const contentRange = result.headers.get("content-range") ?? "*/0";
      return Number(contentRange.split("/")[1] ?? 0) || 0;
    };
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const [critical, errors, last24h] = await Promise.all([
      count("severity|eq|critical"),
      count("severity|eq|error"),
      count(`created_at|gte|${since24h}`),
    ]);
    return {
      incidents,
      total,
      page: data.page,
      pageSize: data.pageSize,
      metrics: { critical, errors, last24h },
    };
  });
