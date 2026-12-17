-- Track the administrator's manual delivery email independently from the payment receipt.
alter table public.emp_orders
  add column if not exists manual_delivery_email_sent_at timestamptz;

comment on column public.emp_orders.manual_delivery_email_sent_at is
  'Timestamp when the administrator-assisted delivery email was accepted by Brevo.';
