create table public.emp_order_download_links (
  order_id uuid not null references public.emp_orders(id) on delete cascade,
  link_id uuid not null references public.emp_download_links(id) on delete cascade,
  download_url text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint emp_order_download_links_pkey primary key (order_id, link_id),
  constraint emp_order_download_links_url_check check (download_url ~* '^https?://')
);

create index emp_order_download_links_link_id_idx on public.emp_order_download_links(link_id);

alter table public.emp_order_download_links enable row level security;
revoke all on table public.emp_order_download_links from anon, authenticated;
grant select, insert on table public.emp_order_download_links to service_role;

-- Freeze the exact active links and URLs for each order as soon as payment is confirmed.
insert into public.emp_order_download_links(order_id, link_id, download_url, position)
select o.id, l.id, l.download_url, l.position
from public.emp_orders as o
join public.emp_download_links as l on l.product_id = o.product_id and l.active = true
where o.status = 'paid' and l.download_url ~* '^https?://'
on conflict (order_id, link_id) do nothing;

create or replace function public.emp_snapshot_order_download_links()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.status = 'paid' and old.status is distinct from 'paid' then
    insert into public.emp_order_download_links(order_id, link_id, download_url, position)
    select new.id, l.id, l.download_url, l.position
    from public.emp_download_links as l
    where l.product_id = new.product_id
      and l.active = true
      and l.download_url ~* '^https?://'
    on conflict (order_id, link_id) do nothing;
  end if;
  return new;
end;
$function$;

revoke all on function public.emp_snapshot_order_download_links() from public, anon, authenticated;

drop trigger if exists emp_snapshot_download_links_after_paid on public.emp_orders;
create trigger emp_snapshot_download_links_after_paid
after update of status on public.emp_orders
for each row
when (old.status is distinct from 'paid' and new.status = 'paid')
execute function public.emp_snapshot_order_download_links();

create table public.emp_download_link_consumptions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.emp_orders(id) on delete cascade,
  link_id uuid not null references public.emp_download_links(id) on delete cascade,
  consumed_at timestamptz not null default now(),
  constraint emp_download_link_consumptions_order_link_key unique (order_id, link_id)
);

create index emp_download_link_consumptions_link_id_idx on public.emp_download_link_consumptions(link_id);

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
  v_download_url text;
  v_remaining integer;
  v_inserted integer;
begin
  if coalesce(p_token_hash, '') = '' or p_link_id is null then
    return;
  end if;

  select t.order_id
    into v_order_id
  from public.emp_download_tokens as t
  join public.emp_orders as o on o.id = t.order_id
  where t.token_hash = p_token_hash
    and o.status = 'paid'
  for update of t, o;

  if not found then
    return;
  end if;

  insert into public.emp_download_link_consumptions(order_id, link_id)
  select v_order_id, entitlement.link_id
  from public.emp_order_download_links as entitlement
  where entitlement.order_id = v_order_id
    and entitlement.link_id = p_link_id
  on conflict (order_id, link_id) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return;
  end if;

  select entitlement.download_url
    into v_download_url
  from public.emp_order_download_links as entitlement
  where entitlement.order_id = v_order_id
    and entitlement.link_id = p_link_id;

  if v_download_url is null then
    return;
  end if;

  select count(*)::integer
    into v_remaining
  from public.emp_order_download_links as entitlement
  where entitlement.order_id = v_order_id
    and not exists (
      select 1
      from public.emp_download_link_consumptions as consumed
      where consumed.order_id = v_order_id
        and consumed.link_id = entitlement.link_id
    );

  return query select v_download_url, v_remaining;
end;
$function$;

revoke all on function public.emp_consume_download_link_once(text, uuid) from public, anon, authenticated;
grant execute on function public.emp_consume_download_link_once(text, uuid) to service_role;
