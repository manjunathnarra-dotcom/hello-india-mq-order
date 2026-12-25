-- 1. Menu Items Table
create table if not exists menu_items (
  id text primary key,
  name text not null,
  category text not null,
  price numeric(8,2) not null,
  description text,
  image_key text default 'none',
  tags jsonb default '[]'::jsonb,
  vegetarian boolean default false,
  gluten_free boolean default false,
  customizable boolean default true,
  curry_rule jsonb,
  available boolean default true
);

-- 2. Shop Config Table
create table if not exists shop_config (
  id text primary key,
  config jsonb not null
);

-- 3. Orders Table
create table if not exists orders (
  id uuid default gen_random_uuid() primary key,
  ticket_number text not null,
  status text not null default 'New',
  customer_name text not null,
  customer_phone text,
  pickup_label text not null,
  include_cutlery boolean default true,
  promo_code text,
  subtotal numeric(8,2) not null,
  discount numeric(8,2) default 0,
  total numeric(8,2) not null,
  items jsonb not null,
  created_at timestamptz default now()
);

-- 4. Enable Realtime for live Kitchen Queue updates
alter publication supabase_realtime add table orders;

-- 5. Enable Row Level Security (RLS)
alter table menu_items enable row level security;
alter table shop_config enable row level security;
alter table orders enable row level security;

-- Public customers can read the menu & shop settings
create policy "Public can read menu"
  on menu_items for select to anon, authenticated using (true);

create policy "Public can read shop config"
  on shop_config for select to anon, authenticated using (true);

-- Only signed-in store staff can edit menu & shop settings
create policy "Staff can manage menu"
  on menu_items for all to authenticated using (true) with check (true);

create policy "Staff can manage shop config"
  on shop_config for all to authenticated using (true) with check (true);

-- Public customers can place new orders
create policy "Public can place orders"
  on orders for insert to anon, authenticated with check (true);

-- Only signed-in store staff can view and update orders
create policy "Staff can view orders"
  on orders for select to authenticated using (true);

create policy "Staff can update orders"
  on orders for update to authenticated using (true) with check (true);
