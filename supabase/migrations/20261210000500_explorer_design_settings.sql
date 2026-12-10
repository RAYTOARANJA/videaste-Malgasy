create table if not exists public.emp_explorer_settings (
  id smallint primary key default 1 check (id = 1),
  settings jsonb not null default '{"categories":[]}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.emp_explorer_settings enable row level security;
revoke all on public.emp_explorer_settings from anon, authenticated;
grant all on public.emp_explorer_settings to service_role;
insert into public.emp_explorer_settings (id, settings)
values (1, '{"categories":[]}'::jsonb)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('explorer-category-assets', 'explorer-category-assets', true, 5242880,
  array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/avif'];