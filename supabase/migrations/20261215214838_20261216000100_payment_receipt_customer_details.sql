-- Store an immutable customer and product snapshot for the payment receipt.
alter table public.emp_orders
  add column if not exists customer_name text not null default '',
  add column if not exists product_name text not null default '',
  add column if not exists product_description text not null default '',
  add column if not exists original_amount bigint not null default 0,
  add column if not exists discount_amount bigint not null default 0,
  add column if not exists provider_transaction_id text;

-- Backfill the product details that can be recovered for existing orders.
update public.emp_orders as o
set product_name = coalesce(nullif(o.product_name, ''), p.name, ''),
    product_description = coalesce(nullif(o.product_description, ''), p.description, ''),
    original_amount = case when o.original_amount = 0 then o.amount else o.original_amount end
from public.emp_products as p
where p.id = o.product_id;

-- Stripe's provider_payment_id becomes the real PaymentIntent after confirmation.
update public.emp_orders
set provider_transaction_id = provider_payment_id
where payment_provider = 'stripe'
  and status = 'paid'
  and provider_transaction_id is null
  and provider_payment_id is not null;
