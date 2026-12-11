create table public.emp_download_link_consumptions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.emp_orders(id) on delete cascade,
  link_id uuid not null references public.emp_download_links(id) on delete cascade,
  consumed_at timestamptz not null default now(),
  constraint emp_download_link_consumptions_order_link_key unique (order_id, link_id)
);

alter table public.emp_download_link_consumptions enable row level security;
revoke all on table public.emp_download_link_consumptions from anon, authenticated;
grant select, insert on table public.emp_download_link_consumptions to service_role;

create or replace function public.emp_consume_download_link_once(
  p_token_hash text,
  p_link_id uuid
)
returns table(download_url text, remaining integer)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_order_id uuid;
  v_product_id uuid;
  v_download_url text;
  v_remaining integer;
  v_inserted integer;
begin
  if coalesce(p_token_hash, '') = '' or p_link_id is null then
    return;
  end if;

  select t.order_id, o.product_id
    into v_order_id, v_product_id
  from public.emp_download_tokens as t
  join public.emp_orders as o on o.id = t.order_id
  where t.token_hash = p_token_hash
    and o.status = 'paid'
  for update of t, o;

  if not found then
    return;
  end if;

  insert into public.emp_download_link_consumptions(order_id, link_id)
  select v_order_id, l.id
  from public.emp_download_links as l
  where l.id = p_link_id
    and l.product_id = v_product_id
    and l.active = true
    and l.download_url ~* '^https?://'
  on conflict (order_id, link_id) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return;
  end if;

  select l.download_url
    into v_download_url
  from public.emp_download_links as l
  where l.id = p_link_id
    and l.product_id = v_product_id
    and l.active = true;

  if v_download_url is null then
    return;
  end if;

  select count(*)::integer
    into v_remaining
  from public.emp_download_links as l
  where l.product_id = v_product_id
    and l.active = true
    and not exists (
      select 1
      from public.emp_download_link_consumptions as c
      where c.order_id = v_order_id
        and c.link_id = l.id
    );

  return query select v_download_url, v_remaining;
end;
$function$;

revoke all on function public.emp_consume_download_link_once(text, uuid) from public, anon, authenticated;
grant execute on function public.emp_consume_download_link_once(text, uuid) to service_role;
