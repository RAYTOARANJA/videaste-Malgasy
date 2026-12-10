create or replace function public.emp_consume_download_link(p_token_hash text, p_link_id uuid)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  t public.emp_download_tokens%rowtype;
  o public.emp_orders%rowtype;
  l public.emp_download_links%rowtype;
  u text;
begin
  select * into t from public.emp_download_tokens where token_hash = p_token_hash for update;
  if not found or t.revoked_at is not null or (t.expires_at is not null and t.expires_at <= now()) then return null; end if;
  select * into o from public.emp_orders where id = t.order_id;
  if not found or o.status <> 'paid' then return null; end if;
  select * into l from public.emp_download_links where id = p_link_id and product_id = o.product_id and active = true;
  if not found then return null; end if;
  u := l.download_url;
  update public.emp_download_tokens set expires_at = coalesce(expires_at, now() + interval '24 hours') where id = t.id;
  insert into public.emp_download_usages(order_id, download_link_id) values (o.id, p_link_id)
    on conflict (order_id, download_link_id) do nothing;
  return u;
end;
$function$;
comment on function public.emp_consume_download_link(text, uuid) is
'Returns the original active external download-page URL for a paid order. First click starts a 24-hour retry window; repeated redirects are allowed during that window.';
