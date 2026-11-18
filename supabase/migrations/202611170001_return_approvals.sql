create table if not exists public.return_requests (
  id uuid primary key,
  order_number text not null references public.orders (order_number),
  customer_email text not null,
  reason text not null check (length(trim(reason)) between 10 and 1000),
  order_status text not null,
  items jsonb not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  decision_note text,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists return_requests_one_pending_per_order
  on public.return_requests (order_number)
  where status = 'pending';

create schema if not exists langgraph_checkpoints;
revoke all on schema langgraph_checkpoints
  from public, anon, authenticated, service_role;

alter table public.return_requests enable row level security;
revoke all on public.return_requests from anon, authenticated;
grant all on public.return_requests to service_role;

create or replace function public.create_return_request(
  p_request_id uuid,
  p_order_number text,
  p_customer_email text,
  p_reason text
)
returns table (
  request_id uuid,
  order_status text,
  items jsonb
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_order_status text;
  v_items jsonb;
  v_request_id uuid;
begin
  if length(trim(coalesce(p_reason, ''))) < 10
    or length(trim(coalesce(p_reason, ''))) > 1000 then
    raise exception 'A return reason between 10 and 1000 characters is required.';
  end if;

  select o.status,
    jsonb_agg(
      jsonb_build_object(
        'productName', oi.product_name,
        'quantity', oi.quantity,
        'unitPrice', oi.unit_price
      )
      order by oi.product_name
    )
  into v_order_status, v_items
  from public.orders as o
  join public.order_items as oi on oi.order_id = o.id
  where o.order_number = upper(trim(p_order_number))
    and o.customer_email = lower(trim(p_customer_email))
  group by o.id, o.status;

  if not found then
    return;
  end if;

  insert into public.return_requests (
    id, order_number, customer_email, reason, order_status, items
  )
  values (
    p_request_id,
    upper(trim(p_order_number)),
    lower(trim(p_customer_email)),
    trim(p_reason),
    v_order_status,
    v_items
  )
  on conflict (order_number) where status = 'pending' do nothing
  returning id into v_request_id;

  if v_request_id is null then
    return;
  end if;

  return query select v_request_id, v_order_status, v_items;
end;
$$;

create or replace function public.resolve_return_request(
  p_request_id uuid,
  p_decision text,
  p_reviewer_email text,
  p_review_note text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_status text;
begin
  if p_decision not in ('approved', 'rejected') then
    raise exception 'A return request can only be approved or rejected.';
  end if;

  update public.return_requests
  set status = p_decision,
      decision_note = nullif(trim(coalesce(p_review_note, '')), ''),
      reviewed_by = lower(trim(p_reviewer_email)),
      reviewed_at = now()
  where id = p_request_id
    and status = 'pending';

  if found then
    return true;
  end if;

  select status into v_status
  from public.return_requests
  where id = p_request_id;

  if v_status = p_decision then
    return true;
  end if;

  raise exception 'Return request was not found or has already been resolved.';
end;
$$;

revoke all on function public.create_return_request(uuid, text, text, text)
  from public, anon, authenticated;
revoke all on function public.resolve_return_request(uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.create_return_request(uuid, text, text, text)
  to service_role;
grant execute on function public.resolve_return_request(uuid, text, text, text)
  to service_role;
