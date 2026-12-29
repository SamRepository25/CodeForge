create table if not exists public.error_incidents (
  request_id uuid primary key,
  error_code text not null
    check (error_code ~ '^CFD-[A-Z0-9-]{3,48}$'),
  http_status smallint not null
    check (http_status between 400 and 599),
  route text not null
    check (char_length(route) between 1 and 512),
  method text not null
    check (method in ('GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'OTHER')),
  source text not null
    check (source in ('server', 'client', 'router', 'api', 'database', 'auth', 'platform')),
  severity text not null default 'error'
    check (severity in ('warning', 'error', 'critical')),
  summary text not null
    check (char_length(summary) between 1 and 240),
  diagnostic_details jsonb not null default '{}'::jsonb,
  deployment_id text,
  created_at timestamptz not null default now()
);

create index if not exists error_incidents_created_at_idx
  on public.error_incidents (created_at desc);

create index if not exists error_incidents_error_code_created_at_idx
  on public.error_incidents (error_code, created_at desc);

alter table public.error_incidents enable row level security;

revoke all on table public.error_incidents from anon, authenticated;
grant all on table public.error_incidents to service_role;

comment on table public.error_incidents is
  'Private CodeForgeDev operational error incidents. Access only through trusted server-side service-role operations.';
