-- CodeForge security regression tests.
-- Run with: supabase test db
--
-- These tests are intentionally catalog-focused: they catch accidental
-- privilege/RLS regressions without requiring production credentials.

begin;

select plan(40);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.contact_messages'::regclass),
  'contact_messages has RLS enabled'
);

select ok(
  not has_table_privilege('anon', 'public.contact_messages', 'SELECT'),
  'anon cannot directly SELECT contact_messages'
);

select ok(
  not has_table_privilege('anon', 'public.contact_attachments', 'SELECT'),
  'anon cannot directly SELECT contact_attachments'
);

select ok(
  not has_function_privilege('anon', 'public.handle_new_user()', 'EXECUTE'),
  'anon cannot execute the trigger-only handle_new_user function'
);

select ok(
  not has_function_privilege('anon', 'public.tg_set_updated_at()', 'EXECUTE'),
  'anon cannot execute the trigger-only updated_at function'
);

select ok(
  not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and not exists (
        select 1
        from unnest(coalesce(p.proconfig, array[]::text[])) cfg
        where cfg like 'search_path=%'
      )
  ),
  'every SECURITY DEFINER function in public pins search_path'
);

select ok(
  not has_table_privilege('anon', 'public.guest_comments', 'INSERT'),
  'anon cannot directly insert guest comments'
);

select ok(
  not has_function_privilege(
    'anon',
    'public.submit_guest_comment(uuid,text,text,text,text)',
    'EXECUTE'
  ),
  'anon cannot execute the guest comment submission RPC'
);

select ok(
  has_function_privilege(
    'service_role',
    'public.submit_guest_comment(uuid,text,text,text,text)',
    'EXECUTE'
  ),
  'service_role can execute the guest comment submission RPC'
);

select ok(
  has_function_privilege(
    'anon',
    'public.increment_post_views(uuid)',
    'EXECUTE'
  ),
  'anon can execute the published-post view counter RPC'
);

select ok(
  not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'guest_comments'
      and policyname = 'guest_comments_insert'
  ),
  'legacy guest_comments INSERT policy is absent'
);

select ok(
  not has_function_privilege(
    'anon',
    'public.submit_contact_message(text,text,text,text,text)',
    'EXECUTE'
  ),
  'anon cannot execute the contact submission RPC'
);

select ok(
  has_function_privilege(
    'service_role',
    'public.submit_contact_message(text,text,text,text,text)',
    'EXECUTE'
  ),
  'service_role can execute the contact submission RPC'
);

select ok(
  not has_function_privilege(
    'anon',
    'public.login_lockout_record_failure(text)',
    'EXECUTE'
  ),
  'anon cannot execute the server-only login lockout RPC'
);

select ok(
  has_function_privilege(
    'service_role',
    'public.login_lockout_record_failure(text)',
    'EXECUTE'
  ),
  'service_role can execute the login lockout RPC'
);

select ok(
  position(
    'public.session_is_aal2()'
    in pg_get_functiondef('public.current_user_admin_write_allowed()'::regprocedure)
  ) > 0,
  'admin write gate requires an AAL2 session'
);


select ok(
  (select relrowsecurity from pg_class where oid = 'public.guest_likes'::regclass),
  'guest_likes has RLS enabled'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.guest_bookmarks'::regclass),
  'guest_bookmarks has RLS enabled'
);

select ok(not has_table_privilege('anon', 'public.guest_likes', 'SELECT'), 'anon cannot read guest_likes');
select ok(not has_table_privilege('anon', 'public.guest_likes', 'INSERT'), 'anon cannot insert guest_likes');
select ok(not has_table_privilege('anon', 'public.guest_likes', 'UPDATE'), 'anon cannot update guest_likes');
select ok(not has_table_privilege('anon', 'public.guest_likes', 'DELETE'), 'anon cannot delete guest_likes');
select ok(not has_table_privilege('authenticated', 'public.guest_likes', 'SELECT'), 'authenticated cannot read guest_likes directly');
select ok(not has_table_privilege('authenticated', 'public.guest_likes', 'INSERT'), 'authenticated cannot insert guest_likes directly');
select ok(not has_table_privilege('authenticated', 'public.guest_likes', 'UPDATE'), 'authenticated cannot update guest_likes directly');
select ok(not has_table_privilege('authenticated', 'public.guest_likes', 'DELETE'), 'authenticated cannot delete guest_likes directly');

select ok(not has_table_privilege('anon', 'public.guest_bookmarks', 'SELECT'), 'anon cannot read guest_bookmarks');
select ok(not has_table_privilege('anon', 'public.guest_bookmarks', 'INSERT'), 'anon cannot insert guest_bookmarks');
select ok(not has_table_privilege('anon', 'public.guest_bookmarks', 'UPDATE'), 'anon cannot update guest_bookmarks');
select ok(not has_table_privilege('anon', 'public.guest_bookmarks', 'DELETE'), 'anon cannot delete guest_bookmarks');
select ok(not has_table_privilege('authenticated', 'public.guest_bookmarks', 'SELECT'), 'authenticated cannot read guest_bookmarks directly');
select ok(not has_table_privilege('authenticated', 'public.guest_bookmarks', 'INSERT'), 'authenticated cannot insert guest_bookmarks directly');
select ok(not has_table_privilege('authenticated', 'public.guest_bookmarks', 'UPDATE'), 'authenticated cannot update guest_bookmarks directly');
select ok(not has_table_privilege('authenticated', 'public.guest_bookmarks', 'DELETE'), 'authenticated cannot delete guest_bookmarks directly');

select ok(
  not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'guest_likes'
      and policyname in ('guest_likes_read', 'guest_likes_insert')
  ),
  'legacy public guest_likes policies are absent'
);
select ok(
  not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'guest_bookmarks'
      and policyname in ('guest_bookmarks_read', 'guest_bookmarks_insert')
  ),
  'legacy public guest_bookmarks policies are absent'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.blog_visitor_token_issues'::regclass),
  'blog visitor token issuance records have RLS enabled'
);
select ok(
  not has_table_privilege('anon', 'public.blog_visitor_token_issues', 'SELECT'),
  'anon cannot read blog visitor token issuance records'
);
select ok(
  not has_function_privilege('anon', 'public.issue_blog_visitor_token(text)', 'EXECUTE'),
  'anon cannot execute the blog visitor token rate-limit RPC'
);
select ok(
  has_function_privilege('service_role', 'public.issue_blog_visitor_token(text)', 'EXECUTE'),
  'service_role can execute the blog visitor token rate-limit RPC'
);

select * from finish();

rollback;
