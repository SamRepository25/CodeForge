import { createStart, createMiddleware } from "@tanstack/react-start";
import { randomUUID } from "node:crypto";
import { recordServerIncident } from "@/lib/error-diagnostics.functions";

import { renderErrorPage, renderMaintenancePage } from "./lib/error-page";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

const maintenanceSettingKey = "site.maintenance_mode";

function isAdminOrAuthPath(pathname: string) {
  return /^\/(?:status|auth|mfa-setup|mfa-verify|forgot-password|reset-password|dashboard|admin)(?:\/|$)/.test(
    pathname,
  );
}

const maintenanceMiddleware = createMiddleware().server(async ({ next, request }) => {
  if (request.method !== "GET" || !request.headers.get("accept")?.includes("text/html")) {
    return next();
  }

  const pathname = new URL(request.url).pathname;
  if (isAdminOrAuthPath(pathname)) return next();

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", maintenanceSettingKey)
      .maybeSingle();
    if (error) throw error;
    if (data?.value === "true") {
      // Let the router resolve unknown paths first so genuine 404 pages remain visible.
      const response = await next();
      if (response.response.status === 404) return response;

      return new Response(renderMaintenancePage({ requestId: randomUUID(), errorCode: "CFD-SERVICE-503" }), {
        status: 503,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "retry-after": "300",
        },
      });
    }
  } catch (error) {
    console.error("Unable to check CodeForge maintenance mode", error);
  }

  return next();
});

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    const requestId = randomUUID();
    const errorCode = "CFD-SERVER-500";
    const route = new URL(request.url).pathname;
    console.error("[CodeForge] request middleware failure", {
      requestId,
      errorCode,
      route,
      method: request.method,
      errorName: error instanceof Error ? error.name : "UnknownError",
      errorMessage: error instanceof Error ? error.message.slice(0, 500) : "Unknown server error",
    });
    await recordServerIncident({
      requestId,
      errorCode,
      status: 500,
      route,
      method: request.method,
      summary: "Request middleware failure.",
      details: {
        errorName: error instanceof Error ? error.name : "UnknownError",
        errorMessage: error instanceof Error ? error.message.slice(0, 500) : "Unknown server error",
        stack: error instanceof Error ? (error.stack?.slice(0, 8000) ?? null) : null,
      },
    });
    return new Response(renderErrorPage({ requestId, errorCode }), {
      status: 500,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-request-id": requestId,
      },
    });
  }
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [maintenanceMiddleware, errorMiddleware],
}));
