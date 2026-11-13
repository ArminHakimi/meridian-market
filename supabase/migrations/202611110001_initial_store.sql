create extension if not exists vector with schema extensions;

create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null,
  description text not null,
  price numeric(10, 2) not null check (price >= 0),
  compare_at_price numeric(10, 2),
  emoji text not null default '✨',
  accent text not null default 'sage',
  stock integer not null default 0 check (stock >= 0),
  featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  source text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null,
  embedding extensions.vector,
  unique (document_id, chunk_index)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  customer_email text not null,
  shipping_address text not null,
  status text not null default 'Processing',
  tracking_number text,
  estimated_delivery date,
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  shipping_fee numeric(10, 2) not null default 0 check (shipping_fee >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id text not null references public.products (id),
  product_name text not null,
  quantity integer not null check (quantity between 1 and 10),
  unit_price numeric(10, 2) not null check (unit_price >= 0)
);

alter table public.products enable row level security;
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

revoke all on public.products, public.documents, public.document_chunks,
  public.orders, public.order_items from anon, authenticated;
grant all on public.products, public.documents, public.document_chunks,
  public.orders, public.order_items to service_role;

create or replace function public.match_document_chunks(
  query_embedding extensions.vector,
  match_count integer default 3
)
returns table (
  title text,
  source text,
  content text,
  similarity double precision
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    d.title,
    d.source,
    c.content,
    (1 - (c.embedding <=> query_embedding))::double precision
  from public.document_chunks as c
  join public.documents as d on d.id = c.document_id
  where c.embedding is not null
  order by c.embedding <=> query_embedding
  limit greatest(1, least(coalesce(match_count, 3), 10));
$$;

create or replace function public.create_store_order(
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
  v_item record;
  v_product public.products%rowtype;
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(10, 2) := 0;
  v_shipping_fee numeric(10, 2);
begin
  if length(trim(coalesce(p_customer_name, ''))) < 2
    or length(trim(coalesce(p_customer_email, ''))) < 5
    or length(trim(coalesce(p_shipping_address, ''))) < 8 then
    raise exception 'Customer and delivery details are required.';
  end if;

  if p_items is null
    or jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) < 1
    or jsonb_array_length(p_items) > 20 then
    raise exception 'The order must contain between 1 and 20 items.';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_items) as requested(product_id text, quantity integer)
    where requested.product_id is null
      or requested.quantity is null
      or requested.quantity < 1
      or requested.quantity > 10
  ) then
    raise exception 'Each quantity must be between 1 and 10.';
  end if;

  v_order_number := 'MM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.orders (
    order_number,
    customer_name,
    customer_email,
    shipping_address,
    subtotal,
    status
  )
  values (
    v_order_number,
    trim(p_customer_name),
    lower(trim(p_customer_email)),
    trim(p_shipping_address),
    0,
    'Processing'
  )
  returning id into v_order_id;

  for v_item in
    select requested.product_id, sum(requested.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as requested(product_id text, quantity integer)
    group by requested.product_id
  loop
    update public.products as p
    set stock = p.stock - v_item.quantity
    where p.id = v_item.product_id
      and p.is_active
      and p.stock >= v_item.quantity
    returning p.* into v_product;

    if not found then
      raise exception 'A product is unavailable or has insufficient stock.';
    end if;

    insert into public.order_items (
      order_id,
      product_id,
      product_name,
      quantity,
      unit_price
    )
    values (
      v_order_id,
      v_product.id,
      v_product.name,
      v_item.quantity,
      v_product.price
    );

    v_subtotal := v_subtotal + (v_product.price * v_item.quantity);
  end loop;

  v_shipping_fee := case when v_subtotal >= 75 then 0 else 6 end;
  update public.orders as o
  set subtotal = v_subtotal, shipping_fee = v_shipping_fee
  where o.id = v_order_id;

  return query
  select v_order_number, v_subtotal, v_shipping_fee,
    v_subtotal + v_shipping_fee, 'Processing'::text;
end;
$$;

revoke all on function public.create_store_order(text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_store_order(text, text, text, jsonb)
  to service_role;

insert into public.products (
  id, name, category, description, price, compare_at_price,
  emoji, accent, stock, featured
)
values
  ('cloud-nine-headphones', 'Cloud Nine Headphones', 'Tech',
   'A little quiet in a noisy world. Wireless, comfy, all day.',
   129, 159, '🎧', 'lavender', 18, true),
  ('weekend-canvas-tote', 'Weekend Canvas Tote', 'Bags',
   'Room for the market, the library, and everything between.',
   68, null, '👜', 'peach', 24, true),
  ('slow-morning-mug', 'Slow Morning Mug', 'Home',
   'Hand-finished stoneware for your first cup of the day.',
   32, null, '☕', 'sand', 31, true),
  ('everywhere-water-bottle', 'Everywhere Water Bottle', 'Outdoors',
   'Keeps drinks cold for 24 hours. Ready when you are.',
   38, null, '🧴', 'mint', 16, true),
  ('soft-landing-throw', 'Soft Landing Throw', 'Home',
   'Recycled cotton, a relaxed weave, and one-more-chapter soft.',
   94, null, '🧶', 'rose', 12, false),
  ('trail-day-pack', 'Trail Day Pack', 'Outdoors',
   'A featherlight pack with space for your just-in-case layer.',
   86, null, '🎒', 'sage', 9, false)
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  price = excluded.price,
  compare_at_price = excluded.compare_at_price,
  emoji = excluded.emoji,
  accent = excluded.accent,
  stock = excluded.stock,
  featured = excluded.featured,
  is_active = true;

insert into public.documents (id, title, source)
values
  ('30000000-0000-4000-8000-000000000001', 'Returns & exchanges', 'Meridian Returns Policy'),
  ('30000000-0000-4000-8000-000000000002', 'Shipping & delivery', 'Meridian Shipping Guide'),
  ('30000000-0000-4000-8000-000000000003', 'Headphones care & warranty', 'Cloud Nine Product Guide'),
  ('30000000-0000-4000-8000-000000000004', 'Materials & sustainability', 'Meridian Materials Guide')
on conflict (id) do update set
  title = excluded.title,
  source = excluded.source;

insert into public.document_chunks (id, document_id, chunk_index, content)
values
  ('40000000-0000-4000-8000-000000000001',
   '30000000-0000-4000-8000-000000000001', 0,
   'Unused items in their original condition can be returned within 30 days of delivery. Start a return by contacting our support team with your order number. Refunds are sent to the original payment method within 5–10 business days after the return is received. Final-sale items cannot be returned.'),
  ('40000000-0000-4000-8000-000000000002',
   '30000000-0000-4000-8000-000000000002', 0,
   'Standard shipping is free on orders over $75 and typically arrives in 3–5 business days. Orders under $75 have a $6 standard shipping fee. Express shipping costs $14 and typically arrives in 1–2 business days. Delivery estimates begin after an order ships.'),
  ('40000000-0000-4000-8000-000000000003',
   '30000000-0000-4000-8000-000000000003', 0,
   'Cloud Nine Headphones include a one-year limited warranty covering manufacturing defects. Battery life is up to 30 hours with noise cancellation off. The headphones are splash-resistant, but are not waterproof. Use the included USB-C cable to charge.'),
  ('40000000-0000-4000-8000-000000000004',
   '30000000-0000-4000-8000-000000000004', 0,
   'The Weekend Canvas Tote is made from 100% cotton canvas. The Soft Landing Throw uses 70% recycled cotton and 30% recycled polyester. Meridian works with small-batch makers and lists verified materials on each product page.')
on conflict (id) do update set
  document_id = excluded.document_id,
  chunk_index = excluded.chunk_index,
  content = excluded.content;

insert into public.orders (
  id, order_number, customer_name, customer_email, shipping_address,
  status, tracking_number, estimated_delivery, subtotal, shipping_fee
)
values (
  '50000000-0000-4000-8000-000000000001',
  'MM-1042',
  'Alex Morgan',
  'alex@example.com',
  '100 Demo Street, Portland, OR 97201',
  'In transit',
  'MER-7K2P9Q',
  date '2026-11-13',
  129,
  0
)
on conflict (order_number) do update set
  status = excluded.status,
  tracking_number = excluded.tracking_number,
  estimated_delivery = excluded.estimated_delivery;

insert into public.order_items (id, order_id, product_id, product_name, quantity, unit_price)
values (
  '60000000-0000-4000-8000-000000000001',
  '50000000-0000-4000-8000-000000000001',
  'cloud-nine-headphones',
  'Cloud Nine Headphones',
  1,
  129
)
on conflict (id) do update set
  order_id = excluded.order_id,
  product_id = excluded.product_id,
  product_name = excluded.product_name,
  quantity = excluded.quantity,
  unit_price = excluded.unit_price;
