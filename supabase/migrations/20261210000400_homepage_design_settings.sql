create table if not exists public.emp_homepage_settings (
  id smallint primary key default 1 check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.emp_homepage_settings enable row level security;
revoke all on public.emp_homepage_settings from anon, authenticated;
grant all on public.emp_homepage_settings to service_role;
insert into public.emp_homepage_settings (id, settings)
values (1, '{}'::jsonb)
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('homepage-assets', 'homepage-assets', true, 5242880,
  array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/avif'];