alter table public.emp_products
  add column if not exists preview_image_url text not null default '';

comment on column public.emp_products.preview_image_url is
  'Optional large product image used as a visual preview when no preview video is provided.';
