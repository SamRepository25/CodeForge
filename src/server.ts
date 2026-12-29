import { randomUUID } from "node:crypto";
import { renderErrorPage, renderForbiddenPage, renderMaintenancePage, renderRateLimitPage } from "./lib/error-page";
import { recordServerIncident } from "./lib/error-diagnostics.functions";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

function errorCode(status: number) {
  if (status === 403) return "CFD-AUTH-403";
  if (status === 404) return "CFD-HTTP-404";
  if (status === 429) return "CFD-RATE-429";
  if (status === 503) return "CFD-SERVICE-503";
  return "CFD-SERVER-500";
}

async function normalizeCustomErrorResponse(request: Request, response: Response, requestId: string): Promise<Response> {
  const status = response.status;
  const acceptsHtml = request.headers.get("accept")?.includes("text/html") ?? false;
  if (
    (status !== 403 && status !== 429 && status !== 503) ||
    (request.method !== "GET" && request.method !== "HEAD") ||
    !acceptsHtml
  ) return response;

  const code = status === 403 ? "CFD-AUTH-403" : status === 429 ? "CFD-RATE-429" : "CFD-SERVICE-503";
  const route = new URL(request.url).pathname;
  const summary = status === 403
    ? "Request was forbidden."
    : status === 429
      ? "Request was rate limited."
      : "Service is temporarily unavailable.";

  await recordServerIncident({
    requestId,
    errorCode: code,
    status,
    route,
    method: request.method,
    summary,
    details: { responseStatus: status },
  });

  const html = status === 403
    ? renderForbiddenPage({ requestId })
    : status === 429
      ? renderRateLimitPage({ requestId })
      : renderMaintenancePage({ requestId, errorCode: code });
  const headers = new Headers(response.headers);
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "no-store");
  headers.set("x-request-id", requestId);
  return new Response(html, { status, statusText: response.statusText, headers });
}

function withRequestId(response: Response, requestId: string) {
  const headers = new Headers(response.headers);
  headers.set("x-request-id", requestId);
  headers.set("cache-control", "no-store");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// h3 may convert an unhandled SSR throw into a generic JSON 500 response.
// The original exception is not reliably exposed by that response, so record
// the observed failure without inventing a more specific root cause.
async function normalizeCatastrophicSsrResponse(
  request: Request,
  response: Response,
  requestId: string,
): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  const pathname = new URL(request.url).pathname;
  const code = "CFD-SERVER-500";
  console.error("[CodeForge] unhandled SSR failure", {
    requestId,
    errorCode: code,
    route: pathname,
    method: request.method,
    deploymentId: process.env.VERCEL_DEPLOYMENT_ID ?? null,
  });
  await recordServerIncident({
    requestId,
    errorCode: code,
    status: 500,
    route: pathname,
    method: request.method,
    summary: "Unhandled server-side rendering failure; inspect correlated deployment logs.",
    details: {
      observedResponse: "h3_unhandled_http_error",
      deploymentId: process.env.VERCEL_DEPLOYMENT_ID ?? null,
    },
  });

  return withRequestId(
    new Response(renderErrorPage({ requestId, errorCode: code }), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    }),
    requestId,
  );
}

const PRIVATE_PATH = /^\/(admin|dashboard|auth|mfa-setup|mfa-verify)(\/|$)/;

function addRobotsHeader(request: Request, response: Response): Response {
  if (!PRIVATE_PATH.test(new URL(request.url).pathname)) return response;
  const headers = new Headers(response.headers);
  headers.set("x-robots-tag", "noindex, nofollow");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const requestId = randomUUID();
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const customError = await normalizeCustomErrorResponse(request, response, requestId);
      const normalized = await normalizeCatastrophicSsrResponse(request, customError, requestId);
      return addRobotsHeader(request, withRequestId(normalized, requestId));
    } catch (error) {
      const pathname = new URL(request.url).pathname;
      const code = "CFD-SERVER-500";
      console.error("[CodeForge] server request failed", {
        requestId,
        errorCode: code,
        route: pathname,
        method: request.method,
        errorName: error instanceof Error ? error.name : "UnknownError",
        errorMessage: error instanceof Error ? error.message.slice(0, 500) : "Unknown server error",
        stack: error instanceof Error ? (error.stack?.slice(0, 8000) ?? null) : null,
      });
      await recordServerIncident({
        requestId,
        errorCode: code,
        status: 500,
        route: pathname,
        method: request.method,
        summary: "Unhandled server request failure.",
        details: {
          errorName: error instanceof Error ? error.name : "UnknownError",
          errorMessage: error instanceof Error ? error.message.slice(0, 500) : "Unknown server error",
          stack: error instanceof Error ? (error.stack?.slice(0, 8000) ?? null) : null,
        },
      });
      const response = new Response(renderErrorPage({ requestId, errorCode: code }), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
      return addRobotsHeader(request, withRequestId(response, requestId));
    }
  },
};
