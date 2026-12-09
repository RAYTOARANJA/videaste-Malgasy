create extension if not exists pgcrypto;
create table public.emp_products(id uuid primary key default gen_random_uuid(),name text not null,price_ariary bigint not null check(price_ariary>0),price_eur_cents bigint not null check(price_eur_cents>0),preview_url text not null,published boolean not null default false,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.emp_download_links(id uuid primary key default gen_random_uuid(),product_id uuid not null references public.emp_products(id) on delete cascade,download_url text not null,position integer not null default 0,active boolean not null default true,created_at timestamptz not null default now());
create table public.emp_orders(id uuid primary key default gen_random_uuid(),order_number text not null unique,product_id uuid not null references public.emp_products(id),customer_email text not null,currency text not null check(currency in('AR','EUR')),amount bigint not null,payment_provider text not null check(payment_provider in('stripe','papi')),provider_payment_id text,status text not null default 'pending' check(status in('pending','paid','failed','refunded')),paid_at timestamptz,receipt_sent_at timestamptz,receipt_sending_at timestamptz,created_at timestamptz not null default now());
create table public.emp_download_tokens(id uuid primary key default gen_random_uuid(),order_id uuid not null unique references public.emp_orders(id) on delete cascade,token_hash text not null unique,expires_at timestamptz,revoked_at timestamptz,created_at timestamptz not null default now());
create table public.emp_download_usages(id uuid primary key default gen_random_uuid(),order_id uuid not null references public.emp_orders(id) on delete cascade,download_link_id uuid not null references public.emp_download_links(id),used_at timestamptz not null default now(),unique(order_id,download_link_id));
create table public.emp_payment_events(id uuid primary key default gen_random_uuid(),provider text not null,event_id text not null,processed_at timestamptz not null default now(),created_at timestamptz not null default now(),unique(provider,event_id));
alter table public.emp_products enable row level security;alter table public.emp_download_links enable row level security;alter table public.emp_orders enable row level security;alter table public.emp_download_tokens enable row level security;alter table public.emp_download_usages enable row level security;alter table public.emp_payment_events enable row level security;
revoke all on public.emp_products,public.emp_download_links,public.emp_orders,public.emp_download_tokens,public.emp_download_usages,public.emp_payment_events from anon,authenticated;grant all on public.emp_products,public.emp_download_links,public.emp_orders,public.emp_download_tokens,public.emp_download_usages,public.emp_payment_events to service_role;
create or replace function public.emp_consume_download_link(p_token_hash text,p_link_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare t public.emp_download_tokens%rowtype;o public.emp_orders%rowtype;l public.emp_download_links%rowtype;u text;n bigint;used bigint;
begin select * into t from public.emp_download_tokens where token_hash=p_token_hash for update;if not found or t.revoked_at is not null or (t.expires_at is not null and t.expires_at<=now()) then return null;end if;
select * into o from public.emp_orders where id=t.order_id;if not found or o.status<>'paid' then return null;end if;
select * into l from public.emp_download_links where id=p_link_id and product_id=o.product_id and active=true;if not found then return null;end if;u:=l.download_url;
insert into public.emp_download_usages(order_id,download_link_id) values(o.id,p_link_id) on conflict(order_id,download_link_id) do nothing;if not found then return null;end if;
select count(*) into n from public.emp_download_links where product_id=o.product_id and active=true;select count(*) into used from public.emp_download_usages x join public.emp_download_links y on y.id=x.download_link_id where x.order_id=o.id and y.active=true;
if used>=n then update public.emp_download_tokens set revoked_at=now() where id=t.id;end if;return u;end $$;
revoke all on function public.emp_consume_download_link(text,uuid) from public,anon,authenticated;grant execute on function public.emp_consume_download_link(text,uuid) to service_role;
-- Atomic, idempotent payment finalization. The order lock prevents concurrent callbacks
-- from creating multiple tokens or delivering a token for an unpaid order.
create or replace function public.emp_mark_order_paid(
  p_order_id uuid,p_provider text,p_payment_id text,p_event_id text,p_token_hash text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare o public.emp_orders%rowtype; v_event_id uuid;
begin
  if p_provider not in ('stripe','papi') or coalesce(p_payment_id,'')='' or coalesce(p_event_id,'')='' or coalesce(p_token_hash,'')='' then raise exception 'Invalid payment finalization arguments'; end if;
  insert into public.emp_payment_events(provider,event_id) values(p_provider,p_event_id) on conflict(provider,event_id) do nothing returning id into v_event_id;
  if v_event_id is null then
    select * into o from public.emp_orders where id=p_order_id for update;
    if found and o.payment_provider=p_provider and o.status='paid' and o.provider_payment_id=p_payment_id
      and exists(select 1 from public.emp_download_tokens where order_id=o.id and token_hash=p_token_hash and revoked_at is null and (expires_at is null or expires_at>now())) then
      return jsonb_build_object('id',o.id,'product_id',o.product_id,'order_number',o.order_number,'customer_email',o.customer_email,'currency',o.currency,'amount',o.amount,'paid_at',o.paid_at);
    end if;
    return null;
  end if;
  select * into o from public.emp_orders where id=p_order_id for update;
  if not found or o.payment_provider<>p_provider then return null; end if;
  if o.status='paid' then
    if o.provider_payment_id=p_payment_id and exists(select 1 from public.emp_download_tokens where order_id=o.id and token_hash=p_token_hash and revoked_at is null and expires_at>now()) then
      return jsonb_build_object('id',o.id,'product_id',o.product_id,'order_number',o.order_number,'customer_email',o.customer_email,'currency',o.currency,'amount',o.amount,'paid_at',o.paid_at);
    end if;
    return null;
  end if;
  if o.status<>'pending' then return null; end if;
  update public.emp_orders set status='paid',paid_at=now(),provider_payment_id=p_payment_id where id=o.id returning * into o;
  insert into public.emp_download_tokens(order_id,token_hash,expires_at) values(o.id,p_token_hash,null);
  return jsonb_build_object('id',o.id,'product_id',o.product_id,'order_number',o.order_number,'customer_email',o.customer_email,'currency',o.currency,'amount',o.amount,'paid_at',o.paid_at);
end; $$;
revoke all on function public.emp_mark_order_paid(uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.emp_mark_order_paid(uuid,text,text,text,text) to service_role;

-- Shared, database-backed admin login throttling for horizontally scaled deployments.
create table public.emp_admin_login_attempts(
  ip_hash text primary key,
  window_started_at timestamptz not null,
  attempts integer not null default 0 check(attempts>=0),
  updated_at timestamptz not null default now()
);
alter table public.emp_admin_login_attempts enable row level security;
revoke all on public.emp_admin_login_attempts from anon,authenticated;
grant all on public.emp_admin_login_attempts to service_role;
create or replace function public.emp_check_admin_login_rate(p_ip_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_attempts integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then return false; end if;
  insert into public.emp_admin_login_attempts(ip_hash,window_started_at,attempts,updated_at)
  values(p_ip_hash,now(),1,now())
  on conflict(ip_hash) do update set
    window_started_at=case when public.emp_admin_login_attempts.window_started_at < now()-interval '15 minutes' then now() else public.emp_admin_login_attempts.window_started_at end,
    attempts=case when public.emp_admin_login_attempts.window_started_at < now()-interval '15 minutes' then 1 else public.emp_admin_login_attempts.attempts+1 end,
    updated_at=now()
  returning attempts into v_attempts;
  delete from public.emp_admin_login_attempts where updated_at < now()-interval '1 day';
  return v_attempts<=5;
end; $$;
revoke all on function public.emp_check_admin_login_rate(text) from public,anon,authenticated;
grant execute on function public.emp_check_admin_login_rate(text) to service_role;

-- Claim a receipt delivery for up to five minutes; retries can reclaim after a failed sender.
create or replace function public.emp_claim_receipt(p_order_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare claimed uuid;
begin
  update public.emp_orders set receipt_sending_at=now()
  where id=p_order_id and status='paid' and receipt_sent_at is null
    and (receipt_sending_at is null or receipt_sending_at < now()-interval '5 minutes')
  returning id into claimed;
  return claimed is not null;
end; $$;
revoke all on function public.emp_claim_receipt(uuid) from public,anon,authenticated;
grant execute on function public.emp_claim_receipt(uuid) to service_role;

-- Restrict the project-level automatic RLS event trigger to database administrators.
revoke all on function public.rls_auto_enable() from public,anon,authenticated;
