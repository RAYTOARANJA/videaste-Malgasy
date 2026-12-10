create table if not exists public.emp_design_assets (
  id integer primary key default 1 check (id = 1),
  logo_url text not null default '',
  fonts jsonb not null default '[]'::jsonb,
  homepage_fonts jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.emp_design_assets enable row level security;
insert into public.emp_design_assets (id) values (1) on conflict (id) do nothing;
alter table public.emp_products add column if not exists name_font_family text not null default '';
alter table public.emp_products add column if not exists description_font_family text not null default '';
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('emp-design-assets','emp-design-assets',true,10485760,array[
  'font/ttf','font/otf','font/woff','font/woff2','application/font-sfnt',
  'application/vnd.ms-opentype','application/font-woff','application/font-woff2',
  'image/png','image/jpeg','image/webp','image/svg+xml'
])
on conflict (id) do update set public=true,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;
