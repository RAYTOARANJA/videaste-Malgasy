create or replace function public.emp_mark_order_paid(
  p_order_id uuid,
  p_provider text,
  p_payment_id text,
  p_event_id text,
  p_token_hash text
) returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  o public.emp_orders%rowtype;
  v_event_id uuid;
begin
  if p_provider not in ('stripe','papi')
     or coalesce(p_payment_id,'')=''
     or coalesce(p_event_id,'')=''
     or coalesce(p_token_hash,'')='' then
    raise exception 'Invalid payment finalization arguments';
  end if;

  insert into public.emp_payment_events(provider,event_id)
  values(p_provider,p_event_id)
  on conflict(provider,event_id) do nothing
  returning id into v_event_id;

  if v_event_id is null then
    select * into o from public.emp_orders where id=p_order_id for update;
    if found and o.payment_provider=p_provider and o.status='paid'
       and o.provider_payment_id=p_payment_id
       and exists (
         select 1 from public.emp_download_tokens
         where order_id=o.id and token_hash=p_token_hash
       ) then
      return jsonb_build_object(
        'id',o.id,'product_id',o.product_id,'order_number',o.order_number,
        'customer_email',o.customer_email,'currency',o.currency,
        'amount',o.amount,'paid_at',o.paid_at
      );
    end if;
    return null;
  end if;

  select * into o from public.emp_orders where id=p_order_id for update;
  if not found or o.payment_provider<>p_provider then return null; end if;

  if o.status='paid' then
    if o.provider_payment_id=p_payment_id and exists (
      select 1 from public.emp_download_tokens
      where order_id=o.id and token_hash=p_token_hash
    ) then
      return jsonb_build_object(
        'id',o.id,'product_id',o.product_id,'order_number',o.order_number,
        'customer_email',o.customer_email,'currency',o.currency,
        'amount',o.amount,'paid_at',o.paid_at
      );
    end if;
    return null;
  end if;

  if o.status<>'pending' then return null; end if;

  update public.emp_orders
  set status='paid',paid_at=now(),provider_payment_id=p_payment_id
  where id=o.id
  returning * into o;

  insert into public.emp_download_tokens(order_id,token_hash)
  values(o.id,p_token_hash);

  return jsonb_build_object(
    'id',o.id,'product_id',o.product_id,'order_number',o.order_number,
    'customer_email',o.customer_email,'currency',o.currency,
    'amount',o.amount,'paid_at',o.paid_at
  );
end;
$function$;

drop function public.emp_consume_download_link(text,uuid);
drop table public.emp_download_usages;
alter table public.emp_download_tokens
  drop column expires_at,
  drop column revoked_at;
