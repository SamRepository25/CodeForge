-- Guest reactions are managed through signed visitor tokens and trusted server functions.
-- The anon/authenticated roles must not read visitor IDs or write/delete other visitors' rows.
BEGIN;

ALTER TABLE public.guest_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS guest_likes_read ON public.guest_likes;
DROP POLICY IF EXISTS guest_likes_insert ON public.guest_likes;
DROP POLICY IF EXISTS guest_bookmarks_read ON public.guest_bookmarks;
DROP POLICY IF EXISTS guest_bookmarks_insert ON public.guest_bookmarks;

REVOKE ALL PRIVILEGES ON TABLE public.guest_likes FROM anon, authenticated;
REVOKE ALL PRIVILEGES ON TABLE public.guest_bookmarks FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.guest_likes TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.guest_bookmarks TO service_role;

COMMIT;
