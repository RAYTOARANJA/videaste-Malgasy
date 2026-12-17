alter table public.emp_design_assets
  add column if not exists email_logo_url text not null default '',
  add column if not exists email_logo_width integer not null default 180 check (email_logo_width between 80 and 480),
  add column if not exists email_logo_alignment text not null default 'center' check (email_logo_alignment in ('center', 'left'));
