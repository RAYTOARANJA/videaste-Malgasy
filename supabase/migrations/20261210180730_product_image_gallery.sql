alter table public.emp_products add column if not exists product_images text[] not null default '{}'::text[];
comment on column public.emp_products.product_images is 'Ordered product gallery image URLs, displayed only when no product thumbnail or preview video is available.';
do $$ begin if not exists (select 1 from pg_constraint where conname = 'emp_products_product_images_limit') then alter table public.emp_products add constraint emp_products_product_images_limit check (cardinality(product_images) <= 20); end if; end $$;
