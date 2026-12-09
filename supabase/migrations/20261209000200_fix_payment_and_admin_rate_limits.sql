-- Correct idempotent payment finalization for non-expiring download tokens.
create or replace function public.emp_mark_order_paid(
  p_order_id uuid,p_provider text,p_payment_id text,p_event_id text,p_token_hash text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare o public.emp_orders%rowtype; v_event_id uuid;
begin
  if p_provider not in ('stripe','papi') or coalesce(p_payment_id,'')='' or coalesce(p_event_id,'')='' or coalesce(p_token_hash,'')='' then
    raise exception 'Invalid payment finalization arguments';
  end if;
  insert into public.emp_payment_events(provider,event_id)
  values(p_provider,p_event_id)
  on conflict(provider,event_id) do nothing
  returning id into v_event_id;

  if v_event_id is null then
    select * into o from public.emp_orders where id=p_order_id for update;
    if found and o.payment_provider=p_provider and o.status='paid' and o.provider_payment_id=p_payment_id
      and exists(select 1 from public.emp_download_tokens where order_id=o.id and token_hash=p_token_hash
        and revoked_at is null and (expires_at is null or expires_at>now())) then
      return jsonb_build_object('id',o.id,'product_id',o.product_id,'order_number',o.order_number,
        'customer_email',o.customer_email,'currency',o.currency,'amount',o.amount,'paid_at',o.paid_at);
    end if;
    return null;
  end if;

  select * into o from public.emp_orders where id=p_order_id for update;
  if not found or o.payment_provider<>p_provider then return null; end if;
  if o.status='paid' then
    if o.provider_payment_id=p_payment_id and exists(
      select 1 from public.emp_download_tokens where order_id=o.id and token_hash=p_token_hash
        and revoked_at is null and (expires_at is null or expires_at>now())
    ) then
      return jsonb_build_object('id',o.id,'product_id',o.product_id,'order_number',o.order_number,
        'customer_email',o.customer_email,'currency',o.currency,'amount',o.amount,'paid_at',o.paid_at);
    end if;
    return null;
  end if;
  if o.status<>'pending' then return null; end if;
  update public.emp_orders set status='paid',paid_at=now(),provider_payment_id=p_payment_id
    where id=o.id returning * into o;
  insert into public.emp_download_tokens(order_id,token_hash,expires_at) values(o.id,p_token_hash,null);
  return jsonb_build_object('id',o.id,'product_id',o.product_id,'order_number',o.order_number,
    'customer_email',o.customer_email,'currency',o.currency,'amount',o.amount,'paid_at',o.paid_at);
end; $$;
revoke all on function public.emp_mark_order_paid(uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.emp_mark_order_paid(uuid,text,text,text,text) to service_role;

-- Login attempts count only failed credentials, not successful logins.
create or replace function public.emp_check_admin_login_rate(p_ip_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_attempts integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then return false; end if;
  select attempts into v_attempts from public.emp_admin_login_attempts
    where ip_hash=p_ip_hash and window_started_at>=now()-interval '15 minutes';
  return coalesce(v_attempts,0)<5;
end; $$;
revoke all on function public.emp_check_admin_login_rate(text) from public,anon,authenticated;
grant execute on function public.emp_check_admin_login_rate(text) to service_role;

create or replace function public.emp_record_admin_login_failure(p_ip_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_attempts integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then return false; end if;
  insert into public.emp_admin_login_attempts(ip_hash,window_started_at,attempts,updated_at)
  values(p_ip_hash,now(),1,now())
  on conflict(ip_hash) do update set
    window_started_at=case when public.emp_admin_login_attempts.window_started_at<now()-interval '15 minutes' then now()
      else public.emp_admin_login_attempts.window_started_at end,
    attempts=case when public.emp_admin_login_attempts.window_started_at<now()-interval '15 minutes' then 1
      else public.emp_admin_login_attempts.attempts+1 end,
    updated_at=now()
  returning attempts into v_attempts;
  delete from public.emp_admin_login_attempts where updated_at<now()-interval '1 day';
  return v_attempts<=5;
end; $$;
revoke all on function public.emp_record_admin_login_failure(text) from public,anon,authenticated;
grant execute on function public.emp_record_admin_login_failure(text) to service_role;

-- Index foreign keys used by admin and download queries.
create index if not exists emp_download_links_product_id_idx on public.emp_download_links(product_id);
create index if not exists emp_download_usages_download_link_id_idx on public.emp_download_usages(download_link_id);
create index if not exists emp_orders_product_id_idx on public.emp_orders(product_id);
