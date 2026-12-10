alter table public.emp_products
  add column if not exists category_slug text,
  add column if not exists subcategory text;

create index if not exists emp_products_category_subcategory_published_idx
  on public.emp_products (category_slug, subcategory, created_at desc)
  where published = true;
