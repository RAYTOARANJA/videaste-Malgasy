-- Manual assisted delivery configuration. The external product URL is admin-only and is never selected by public product endpoints.
alter table public.emp_products
  add column if not exists delivery_mode text not null default 'automatic',
  add column if not exists manual_delivery_url text,
  add column if not exists manual_confirmation_message text not null default 'Votre paiement a été confirmé. Votre lien de téléchargement vous sera envoyé par email dans un délai maximum de 10 minutes.',
  add column if not exists manual_delivery_eta_minutes integer not null default 10,
  add column if not exists manual_link_expiry_hours integer not null default 24;

alter table public.emp_products
  drop constraint if exists emp_products_delivery_mode_check,
  add constraint emp_products_delivery_mode_check check (delivery_mode in ('automatic','manual')),
  drop constraint if exists emp_products_manual_delivery_eta_check,
  add constraint emp_products_manual_delivery_eta_check check (manual_delivery_eta_minutes between 1 and 1440),
  drop constraint if exists emp_products_manual_link_expiry_check,
  add constraint emp_products_manual_link_expiry_check check (manual_link_expiry_hours between 1 and 720),
  drop constraint if exists emp_products_manual_delivery_url_check,
  add constraint emp_products_manual_delivery_url_check check (
    delivery_mode <> 'manual' or
    (manual_delivery_url is not null and manual_delivery_url ~* '^https?://')
  );

alter table public.emp_orders
  add column if not exists customer_country text not null default '',
  add column if not exists manual_sms_sent_at timestamptz;

comment on column public.emp_products.manual_delivery_url is 'Private admin-only URL copied into TextBee SMS; never expose through public product queries.';
