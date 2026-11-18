create table if not exists public.customer_profiles (
  customer_id uuid primary key references auth.users (id) on delete cascade,
  customer_name text not null check (length(trim(customer_name)) between 2 and 100),
  shipping_address text not null check (length(trim(shipping_address)) between 8 and 500),
  updated_at timestamptz not null default now()
);

alter table public.customer_profiles enable row level security;

revoke all on public.customer_profiles from public, anon, authenticated;
grant all on public.customer_profiles to service_role;
