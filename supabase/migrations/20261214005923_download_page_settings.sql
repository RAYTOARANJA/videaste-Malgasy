create table public.download_page_settings (
  id smallint primary key default 1 check (id = 1),
  background_type text not null default 'color'
    check (background_type in ('color', 'image', 'video', 'youtube', 'vimeo')),
  background_url text not null default '',
  updated_at timestamptz not null default now(),
  constraint download_background_url_check
    check (background_url = '' or background_url ~* '^https?://')
);

alter table public.download_page_settings enable row level security;

revoke all on public.download_page_settings from anon, authenticated;
grant all on public.download_page_settings to service_role;
