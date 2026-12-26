import { createServerFn } from "@tanstack/react-start";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { getClientIp } from "@/lib/turnstile.server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN_VERSION = "v1";

function signingKey(): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Blog engagement is temporarily unavailable.");
  return key;
}

function signVisitorId(visitorId: string): string {
  return createHmac("sha256", signingKey())
    .update(`${TOKEN_VERSION}.${visitorId}`)
    .digest("base64url");
}

function issueVisitorToken(): string {
  const visitorId = randomUUID();
  return `${TOKEN_VERSION}.${visitorId}.${signVisitorId(visitorId)}`;
}

function verifyVisitorToken(token: string): string | null {
  if (token.length > 256) return null;
  const [version, visitorId, signature, extra] = token.split(".");
  if (extra !== undefined || version !== TOKEN_VERSION || !UUID_PATTERN.test(visitorId ?? "") || !signature) {
    return null;
  }

  const expected = Buffer.from(signVisitorId(visitorId));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  return visitorId;
}

function validateVisitorToken(data: unknown) {
  if (!data || typeof data !== "object") throw new Error("Invalid visitor request.");
  const value = data as Record<string, unknown>;
  return { token: typeof value.token === "string" ? value.token : "" };
}

function validateEngagementRequest(data: unknown) {
  if (!data || typeof data !== "object") throw new Error("Invalid engagement request.");
  const value = data as Record<string, unknown>;
  const postId = typeof value.postId === "string" ? value.postId : "";
  const visitorToken = typeof value.visitorToken === "string" ? value.visitorToken : "";
  if (!UUID_PATTERN.test(postId)) throw new Error("Invalid article.");
  if (!visitorToken || visitorToken.length > 256) throw new Error("Visitor verification required.");
  return { postId, visitorToken };
}

export const getOrCreateBlogVisitorToken = createServerFn({ method: "POST" })
  .inputValidator(validateVisitorToken)
  .handler(async ({ data }) => {
    if (verifyVisitorToken(data.token)) return { token: data.token };

    // Rate-limit token issuance by a one-way IP hash. Existing valid tokens
    // are reusable without consuming another issuance slot.
    const requestIp = getClientIp();
    const ip = requestIp && requestIp !== "unknown"
      ? requestIp
      : process.env.NODE_ENV === "production"
        ? ""
        : "local-development";
    if (!ip) {
      throw new Error("Unable to verify this request. Please try again.");
    }
    const ipHashSalt = process.env.CONTACT_IP_HASH_SALT || signingKey();
    const ipHash = createHash("sha256").update(`${ipHashSalt}:${ip}`).digest("hex");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: allowed, error } = await supabaseAdmin.rpc("issue_blog_visitor_token", {
      p_ip_hash: ipHash,
    });
    if (error) {
      console.error("[blog-engagement] token rate-limit check failed", error);
      throw new Error("Blog reactions are temporarily unavailable. Please try again.");
    }
    if (!allowed) {
      throw new Error("Too many reaction requests from this network. Please try again in a few minutes.");
    }

    return { token: issueVisitorToken() };
  });

export const getBlogEngagement = createServerFn({ method: "POST" })
  .inputValidator(validateEngagementRequest)
  .handler(async ({ data }) => {
    const visitorId = verifyVisitorToken(data.visitorToken);
    if (!visitorId) throw new Error("Visitor verification expired. Refresh the page and try again.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: post, error: postError } = await supabaseAdmin
      .from("posts")
      .select("id")
      .eq("id", data.postId)
      .eq("published", true)
      .maybeSingle();
    if (postError || !post) throw new Error("Article not found.");

    const [likes, ownLike, ownBookmark] = await Promise.all([
      supabaseAdmin.from("guest_likes").select("id", { count: "exact", head: true }).eq("post_id", data.postId),
      supabaseAdmin.from("guest_likes").select("id").eq("post_id", data.postId).eq("visitor_id", visitorId).maybeSingle(),
      supabaseAdmin.from("guest_bookmarks").select("id").eq("post_id", data.postId).eq("visitor_id", visitorId).maybeSingle(),
    ]);

    if (likes.error || ownLike.error || ownBookmark.error) {
      console.error("[blog-engagement] lookup failed", likes.error ?? ownLike.error ?? ownBookmark.error);
      throw new Error("Unable to load article reactions.");
    }

    return {
      likesCount: likes.count ?? 0,
      liked: !!ownLike.data,
      bookmarked: !!ownBookmark.data,
    };
  });

export const toggleBlogEngagement = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    const request = validateEngagementRequest(data);
    const value = data as Record<string, unknown>;
    const kind = value.kind;
    if (kind !== "like" && kind !== "bookmark") throw new Error("Invalid engagement type.");
    if (typeof value.active !== "boolean") throw new Error("Invalid engagement state.");
    return { ...request, kind, active: value.active };
  })
  .handler(async ({ data }) => {
    const visitorId = verifyVisitorToken(data.visitorToken);
    if (!visitorId) throw new Error("Visitor verification expired. Refresh the page and try again.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: post, error: postError } = await supabaseAdmin
      .from("posts")
      .select("id")
      .eq("id", data.postId)
      .eq("published", true)
      .maybeSingle();
    if (postError || !post) throw new Error("Article not found.");

    const table = data.kind === "like" ? "guest_likes" : "guest_bookmarks";
    const result = data.active
      ? await supabaseAdmin.from(table).upsert(
          { post_id: data.postId, visitor_id: visitorId },
          { onConflict: "post_id,visitor_id", ignoreDuplicates: true },
        )
      : await supabaseAdmin
          .from(table)
          .delete()
          .eq("post_id", data.postId)
          .eq("visitor_id", visitorId);

    if (result.error) {
      console.error("[blog-engagement] update failed", result.error);
      throw new Error("Unable to update your reaction. Please try again.");
    }

    return { success: true };
  });
