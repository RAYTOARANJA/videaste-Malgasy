-- Track the administrator's manual delivery email independently from the payment receipt.
alter table public.emp_orders
  add column if not exists manual_delivery_email_sent_at timestamptz;

comment on column public.emp_orders.manual_delivery_email_sent_at is
  'Timestamp when the administrator-assisted delivery email was accepted by Brevo.';

alter table public.emp_products
  add column if not exists manual_delivery_url text;

comment on column public.emp_products.manual_delivery_url is
  'Private URL used for administrator-managed manual product delivery.';
