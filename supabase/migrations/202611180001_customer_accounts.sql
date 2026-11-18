alter table public.orders
  add column if not exists customer_id uuid references auth.users (id) on delete set null;

create index if not exists orders_customer_id_created_at_idx
  on public.orders (customer_id, created_at desc)
  where customer_id is not null;

update public.orders as o
set customer_id = u.id
from auth.users as u
where o.customer_id is null
  and u.email_confirmed_at is not null
  and lower(trim(u.email)) = lower(trim(o.customer_email));

create or replace function public.create_store_order_for_customer(
  p_customer_id uuid,
  p_customer_name text,
  p_customer_email text,
  p_shipping_address text,
  p_items jsonb
)
returns table (
  order_number text,
  subtotal numeric,
  shipping_fee numeric,
  total numeric,
  status text
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_created record;
begin
  if not exists (
    select 1
    from auth.users as u
    where u.id = p_customer_id
      and u.email_confirmed_at is not null
      and lower(trim(u.email)) = lower(trim(p_customer_email))
  ) then
    raise exception 'A verified customer account matching the order email is required.';
  end if;

  select *
  into v_created
  from public.create_store_order(
    p_customer_name,
    p_customer_email,
    p_shipping_address,
    p_items
  );

  update public.orders
  set customer_id = p_customer_id
  where public.orders.order_number = v_created.order_number;

  return query
  select v_created.order_number,
    v_created.subtotal,
    v_created.shipping_fee,
    v_created.total,
    v_created.status;
end;
$$;

create or replace function public.claim_customer_orders(
  p_customer_id uuid,
  p_customer_email text
)
returns integer
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_claimed_count integer;
begin
  if not exists (
    select 1
    from auth.users as u
    where u.id = p_customer_id
      and u.email_confirmed_at is not null
      and lower(trim(u.email)) = lower(trim(p_customer_email))
  ) then
    raise exception 'A verified customer account matching this email is required.';
  end if;

  update public.orders
  set customer_id = p_customer_id
  where customer_id is null
    and lower(trim(customer_email)) = lower(trim(p_customer_email));

  get diagnostics v_claimed_count = row_count;
  return v_claimed_count;
end;
$$;

revoke all on function public.create_store_order_for_customer(uuid, text, text, text, jsonb)
  from public, anon, authenticated;
revoke all on function public.claim_customer_orders(uuid, text)
  from public, anon, authenticated;
grant execute on function public.create_store_order_for_customer(uuid, text, text, text, jsonb)
  to service_role;
grant execute on function public.claim_customer_orders(uuid, text)
  to service_role;
