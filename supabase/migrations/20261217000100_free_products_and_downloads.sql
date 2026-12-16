-- Free products and one-time downloads, separate from paid order tokens.
alter table public.emp_products
  add column if not exists is_free boolean not null default false,
  add column if not exists free_label text not null default 'GRATUIT',
  add column if not exists free_label_color text not null default '#ffdb00',
  add column if not exists free_label_font_family text not null default 'Arial, sans-serif',
  add column if not exists free_label_font_size integer not null default 13;

alter table public.emp_products
  drop constraint if exists emp_products_price_ariary_check,
  drop constraint if exists emp_products_price_eur_cents_check;
DO $$ BEGIN
  alter table public.emp_products add constraint emp_products_price_ariary_free_check
    check ((is_free = true and price_ariary = 0) or (is_free = false and price_ariary > 0));
exception when duplicate_object then null; END $$;
DO $$ BEGIN
  alter table public.emp_products add constraint emp_products_price_eur_free_check
    check ((is_free = true and price_eur_cents = 0) or (is_free = false and price_eur_cents > 0));
exception when duplicate_object then null; END $$;

DO $$ BEGIN
  alter table public.emp_products add constraint emp_products_free_label_size_check
    check (free_label_font_size between 8 and 48);
exception when duplicate_object then null; END $$;

create table if not exists public.emp_free_download_tokens (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.emp_products(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  created_at timestamptz not null default now()
);
create index if not exists emp_free_download_tokens_product_id_idx
  on public.emp_free_download_tokens(product_id);
alter table public.emp_free_download_tokens enable row level security;
revoke all on public.emp_free_download_tokens from anon, authenticated;
grant all on public.emp_free_download_tokens to service_role;

create table if not exists public.emp_free_download_consumptions (
  id uuid primary key default gen_random_uuid(),
  token_id uuid not null references public.emp_free_download_tokens(id) on delete cascade,
  link_id uuid not null references public.emp_download_links(id) on delete cascade,
  consumed_at timestamptz not null default now(),
  constraint emp_free_download_consumptions_token_link_key unique(token_id, link_id)
);
create index if not exists emp_free_download_consumptions_token_id_idx
  on public.emp_free_download_consumptions(token_id);
alter table public.emp_free_download_consumptions enable row level security;
revoke all on public.emp_free_download_consumptions from anon, authenticated;
grant all on public.emp_free_download_consumptions to service_role;

create or replace function public.emp_consume_free_download_link_once(
  p_token_hash text,
  p_link_id uuid
)
returns table(download_url text, remaining integer)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_token_id uuid;
  v_product_id uuid;
  v_download_url text;
  v_remaining integer;
  v_inserted integer;
begin
  if coalesce(p_token_hash, '') = '' or p_link_id is null then return; end if;

  select t.id, t.product_id
    into v_token_id, v_product_id
  from public.emp_free_download_tokens as t
  join public.emp_products as p on p.id = t.product_id
  where t.token_hash = p_token_hash
    and t.expires_at > now()
    and p.published = true
    and p.is_free = true
  for update of t;

  if not found then return; end if;

  select l.download_url
    into v_download_url
  from public.emp_download_links as l
  where l.id = p_link_id
    and l.product_id = v_product_id
    and l.active = true
    and l.download_url ~* '^https?://';

  if v_download_url is null then return; end if;

  insert into public.emp_free_download_consumptions(token_id, link_id)
  values(v_token_id, p_link_id)
  on conflict(token_id, link_id) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then return; end if;

  select count(*)::integer into v_remaining
  from public.emp_download_links as l
  where l.product_id = v_product_id
    and l.active = true
    and l.download_url ~* '^https?://'
    and not exists (
      select 1 from public.emp_free_download_consumptions as c
      where c.token_id = v_token_id and c.link_id = l.id
    );

  return query select v_download_url, v_remaining;
end;
$function$;

revoke all on function public.emp_consume_free_download_link_once(text, uuid)
  from public, anon, authenticated;
grant execute on function public.emp_consume_free_download_link_once(text, uuid)
  to service_role;
