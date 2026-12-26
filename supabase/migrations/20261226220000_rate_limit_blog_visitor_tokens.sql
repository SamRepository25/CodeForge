-- Rate-limit anonymous blog visitor-token issuance by a one-way IP hash.
-- Valid signed tokens are reusable and do not consume another issuance slot.
BEGIN;

CREATE TABLE IF NOT EXISTS public.blog_visitor_token_issues (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip_hash text NOT NULL CHECK (ip_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS blog_visitor_token_issues_ip_created_idx
  ON public.blog_visitor_token_issues (ip_hash, created_at DESC);

ALTER TABLE public.blog_visitor_token_issues ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.blog_visitor_token_issues FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.blog_visitor_token_issues TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.blog_visitor_token_issues_id_seq TO service_role;

CREATE OR REPLACE FUNCTION public.issue_blog_visitor_token(p_ip_hash text)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  recent_issues integer;
BEGIN
  IF p_ip_hash IS NULL OR p_ip_hash !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid visitor rate-limit key';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(p_ip_hash));

  DELETE FROM public.blog_visitor_token_issues
  WHERE created_at < now() - interval '24 hours';

  SELECT count(*)::integer
  INTO recent_issues
  FROM public.blog_visitor_token_issues
  WHERE ip_hash = p_ip_hash
    AND created_at >= now() - interval '10 minutes';

  IF recent_issues >= 20 THEN
    RETURN false;
  END IF;

  INSERT INTO public.blog_visitor_token_issues (ip_hash)
  VALUES (p_ip_hash);

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.issue_blog_visitor_token(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.issue_blog_visitor_token(text) TO service_role;

-- Refresh only the untouched legacy default About headline. Preserve any
-- headline the site owner has already customized in Site Settings.
UPDATE public.site_settings
SET value = 'CSE Student | Cloud, IT Infrastructure, Networking & Cybersecurity',
    updated_at = now()
WHERE key = 'about_headline'
  AND value = 'B.E. CSE Student | Tech Enthusiast | Exploring Software, AI, Cybersecurity & Digital Systems';

COMMIT;
