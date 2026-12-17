-- Manual assisted delivery configuration. The external product URL lives in a private table.
alter table public.emp_products
  add column if not exists delivery_mode text not null default 'automatic',
  add column if not exists manual_confirmation_message text not null default 'Votre paiement a été confirmé. Votre lien de téléchargement vous sera envoyé par email dans un délai maximum de 10 minutes.',
  add column if not exists manual_delivery_eta_minutes integer not null default 10,
  add column if not exists manual_link_expiry_hours integer not null default 24;

alter table public.emp_products
  drop constraint if exists emp_products_delivery_mode_check,
  add constraint emp_products_delivery_mode_check check (delivery_mode in ('automatic','manual')),
  drop constraint if exists emp_products_manual_delivery_eta_check,
  add constraint emp_products_manual_delivery_eta_check check (manual_delivery_eta_minutes between 1 and 1440),
  drop constraint if exists emp_products_manual_link_expiry_check,
  add constraint emp_products_manual_link_expiry_check check (manual_link_expiry_hours between 1 and 720);

create table if not exists public.emp_product_manual_delivery_urls (
  product_id uuid primary key references public.emp_products(id) on delete cascade,
  url text not null check (url ~* '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.emp_product_manual_delivery_urls enable row level security;
revoke all on public.emp_product_manual_delivery_urls from public, anon, authenticated;
grant all on public.emp_product_manual_delivery_urls to service_role;

alter table public.emp_orders
  add column if not exists customer_country text not null default '',
  add column if not exists manual_sms_sent_at timestamptz,\n  add column if not exists manual_delivery_email_sent_at timestamptz,
  add column if not exists manual_confirmation_sent_at timestamptz;

comment on table public.emp_product_manual_delivery_urls is 'Private admin/server-only external product URLs used exclusively in administrator-assisted delivery workflows.';
comment on column public.emp_products.delivery_mode is 'automatic preserves the original download flow; manual sends a payment confirmation email and waits for administrator-assisted email delivery.';
