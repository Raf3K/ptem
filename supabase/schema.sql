-- =====================================================================
-- BLACK LOVE E-COMMERCE - SUPABASE SCHEMA
-- Jalankan SEKALI di Supabase Dashboard > SQL Editor (aman dijalankan ulang).
-- Urutan: extensions, enums, tables, indexes, functions, triggers, views,
--         RLS, policies, storage, seed data.
-- Semua nilai uang = integer Rupiah (tanpa desimal).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. EXTENSIONS
-- ---------------------------------------------------------------------
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------
-- 2. ENUM TYPES (dibungkus DO agar idempotent)
-- ---------------------------------------------------------------------
do $$ begin create type public.user_role as enum ('customer','admin','super_admin'); exception when duplicate_object then null; end $$;
do $$ begin create type public.gender_type as enum ('men','women','unisex','kids'); exception when duplicate_object then null; end $$;
do $$ begin create type public.voucher_type as enum ('percent','fixed'); exception when duplicate_object then null; end $$;
do $$ begin create type public.order_status as enum ('pending_payment','paid','processing','packed','shipped','in_transit','delivered','cancelled'); exception when duplicate_object then null; end $$;
do $$ begin create type public.payment_status as enum ('pending','paid','failed','expired','refunded','cancelled'); exception when duplicate_object then null; end $$;
do $$ begin create type public.payment_method as enum ('bank_transfer','virtual_account','qris','ewallet','card','cod'); exception when duplicate_object then null; end $$;
do $$ begin create type public.review_status as enum ('published','hidden','pending'); exception when duplicate_object then null; end $$;
do $$ begin create type public.alert_type as enum ('back_in_stock','price_drop'); exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 3. TABLES
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  avatar_url text,
  role public.user_role not null default 'customer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Rumah',
  recipient_name text not null,
  phone text not null,
  province text not null,
  city text not null,
  district text not null,
  subdistrict text not null,
  postal_code text not null,
  full_address text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sku text not null unique,
  description text,
  material text,
  brand_id uuid references public.brands(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  gender public.gender_type not null default 'unisex',
  base_price integer not null check (base_price >= 0),
  discount_price integer check (discount_price is null or (discount_price >= 0 and discount_price <= base_price)),
  cost_price integer not null default 0 check (cost_price >= 0),   -- harga modal (untuk laporan keuntungan)
  is_active boolean not null default true,
  is_new_arrival boolean not null default false,
  is_best_seller boolean not null default false,
  is_featured boolean not null default false,
  avg_rating numeric(3,2) not null default 0,
  review_count integer not null default 0,
  sold_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.colors (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  hex_code text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.shoe_sizes (
  id uuid primary key default gen_random_uuid(),
  eu integer not null unique,
  us numeric(3,1) not null,
  uk numeric(3,1) not null
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_id uuid references public.colors(id) on delete set null,
  image_url text not null,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_id uuid not null references public.colors(id) on delete restrict,
  size_id uuid not null references public.shoe_sizes(id) on delete restrict,
  sku text not null unique,
  price_override integer check (price_override is null or price_override >= 0),
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, color_id, size_id)
);

create table if not exists public.inventory_logs (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  change_qty integer not null,
  stock_before integer not null,
  stock_after integer not null,
  reason text not null,
  reference_id uuid,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity integer not null default 1 check (quantity > 0),
  saved_for_later boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.vouchers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text,
  type public.voucher_type not null,
  value integer not null check (value > 0),
  min_purchase integer not null default 0 check (min_purchase >= 0),
  max_discount integer check (max_discount is null or max_discount >= 0),
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  start_at timestamptz,
  end_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.flash_sales (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at)
);

create table if not exists public.flash_sale_items (
  id uuid primary key default gen_random_uuid(),
  flash_sale_id uuid not null references public.flash_sales(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  sale_price integer not null check (sale_price >= 0),
  stock_limit integer not null check (stock_limit >= 0),
  sold integer not null default 0 check (sold >= 0),
  unique (flash_sale_id, product_id)
);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text not null,
  link_url text,
  position text not null default 'hero',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  start_at timestamptz,
  end_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence if not exists public.order_number_seq start 1000;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  customer_email text,
  address jsonb not null,                       -- snapshot alamat
  subtotal integer not null check (subtotal >= 0),
  discount_amount integer not null default 0 check (discount_amount >= 0),
  shipping_cost integer not null default 0 check (shipping_cost >= 0),
  total integer not null check (total >= 0),
  voucher_id uuid references public.vouchers(id) on delete set null,
  status public.order_status not null default 'pending_payment',
  payment_status public.payment_status not null default 'pending',
  notes text,
  payment_due_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  flash_sale_item_id uuid references public.flash_sale_items(id) on delete set null,
  product_name text not null,
  product_image text,
  color_name text not null,
  size_label text not null,
  unit_price integer not null check (unit_price >= 0),
  unit_cost integer not null default 0,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status public.order_status not null,
  note text,
  created_by uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  method public.payment_method not null,
  status public.payment_status not null default 'pending',
  amount integer not null check (amount >= 0),
  gateway_ref text,
  gateway_payload jsonb,
  proof_url text,                                -- path di bucket payment-proofs
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shipping (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  courier text,
  service text,
  tracking_number text,
  estimated_days text,
  shipping_cost integer not null default 0 check (shipping_cost >= 0),
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  photos text[] not null default '{}',
  is_verified_purchase boolean not null default true,
  status public.review_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id, order_id)
);

create table if not exists public.voucher_usages (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null references public.vouchers(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid not null unique references public.orders(id) on delete cascade,
  discount_amount integer not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  message text,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.stock_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  type public.alert_type not null,
  created_at timestamptz not null default now()
);
create unique index if not exists stock_alerts_unique on public.stock_alerts
  (user_id, product_id, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid), type);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'open' check (status in ('open','closed')),
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  is_from_admin boolean not null default false,
  message text not null check (length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text,
  message text not null,
  is_handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4. INDEXES
-- ---------------------------------------------------------------------
create index if not exists idx_addresses_user on public.addresses(user_id);
create unique index if not exists idx_addresses_one_default on public.addresses(user_id) where is_default;
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_brand on public.products(brand_id);
create index if not exists idx_products_flags on public.products(is_active, is_new_arrival, is_best_seller, is_featured);
create index if not exists idx_products_name_trgm on public.products using gin (name gin_trgm_ops);
create index if not exists idx_product_images_product on public.product_images(product_id, color_id);
create index if not exists idx_variants_product on public.product_variants(product_id);
create index if not exists idx_inventory_logs_variant on public.inventory_logs(variant_id, created_at desc);
create index if not exists idx_cart_items_cart on public.cart_items(cart_id);
create index if not exists idx_wishlists_user on public.wishlists(user_id);
create index if not exists idx_wishlists_product on public.wishlists(product_id);
create index if not exists idx_flash_items_product on public.flash_sale_items(product_id);
create index if not exists idx_orders_user on public.orders(user_id, created_at desc);
create index if not exists idx_orders_status on public.orders(status, created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_items_product on public.order_items(product_id);
create index if not exists idx_status_history_order on public.order_status_history(order_id, created_at);
create index if not exists idx_payments_order on public.payments(order_id);
create index if not exists idx_reviews_product on public.reviews(product_id, status, created_at desc);
create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);
create index if not exists idx_chat_messages_conv on public.chat_messages(conversation_id, created_at);
create index if not exists idx_stock_alerts_product on public.stock_alerts(product_id);

-- ---------------------------------------------------------------------
-- 5. FUNCTIONS
-- ---------------------------------------------------------------------

-- 5.1 updated_at otomatis
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- 5.2 is_admin() untuk RLS (SECURITY DEFINER agar tidak rekursif)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin','super_admin') and is_active
  );
$$;

-- 5.3 Profil otomatis saat user register
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture')
  ) on conflict (id) do nothing;
  insert into public.carts (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end $$;

-- 5.4 Customer tidak boleh mengubah role / status aktif sendiri
create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() null = dijalankan dari SQL Editor / service role (diizinkan)
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role or new.is_active is distinct from old.is_active then
      raise exception 'Anda tidak memiliki izin untuk mengubah role atau status akun.';
    end if;
  end if;
  return new;
end $$;

-- 5.5 Hanya satu alamat default per user
create or replace function public.ensure_single_default_address() returns trigger
language plpgsql as $$
begin
  if new.is_default then
    update public.addresses set is_default = false
    where user_id = new.user_id and id <> new.id and is_default;
  end if;
  return new;
end $$;

-- 5.6 Hitung ulang rating produk
create or replace function public.refresh_product_rating() returns trigger
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  for pid in select distinct x from unnest(array[
      case when tg_op in ('UPDATE','DELETE') then old.product_id end,
      case when tg_op in ('INSERT','UPDATE') then new.product_id end]) x where x is not null
  loop
    update public.products p set
      avg_rating = coalesce((select round(avg(rating)::numeric, 2) from public.reviews r where r.product_id = pid and r.status = 'published'), 0),
      review_count = (select count(*) from public.reviews r where r.product_id = pid and r.status = 'published')
    where p.id = pid;
  end loop;
  return null;
end $$;

-- 5.7 Catat inventory_logs saat stok berubah
create or replace function public.log_stock_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.stock is distinct from old.stock then
    insert into public.inventory_logs (variant_id, change_qty, stock_before, stock_after, reason, reference_id, created_by)
    values (
      new.id, new.stock - old.stock, old.stock, new.stock,
      coalesce(nullif(current_setting('app.stock_reason', true), ''), 'manual_adjustment'),
      nullif(current_setting('app.stock_ref', true), '')::uuid,
      auth.uid()
    );
  end if;
  return new;
end $$;

-- 5.8 Stok kembali tersedia: notifikasi wishlist & stock_alerts
create or replace function public.notify_back_in_stock() returns trigger
language plpgsql security definer set search_path = public as $$
declare pname text; pslug text;
begin
  if old.stock = 0 and new.stock > 0 then
    select name, slug into pname, pslug from public.products where id = new.product_id;
    insert into public.notifications (user_id, type, title, message, link)
    select distinct u.user_id, 'back_in_stock', 'Stok tersedia kembali',
           pname || ' sudah tersedia lagi. Segera amankan ukuranmu!', '/products/' || pslug
    from (
      select user_id from public.stock_alerts
        where type = 'back_in_stock' and product_id = new.product_id
          and (variant_id = new.id or variant_id is null)
      union
      select user_id from public.wishlists where product_id = new.product_id
    ) u;
    delete from public.stock_alerts
      where type = 'back_in_stock' and (variant_id = new.id);
  end if;
  return new;
end $$;

-- 5.9 Harga turun: notifikasi wishlist & stock_alerts
create or replace function public.notify_price_drop() returns trigger
language plpgsql security definer set search_path = public as $$
declare old_eff integer; new_eff integer;
begin
  old_eff := coalesce(old.discount_price, old.base_price);
  new_eff := coalesce(new.discount_price, new.base_price);
  if new_eff < old_eff then
    insert into public.notifications (user_id, type, title, message, link)
    select distinct u.user_id, 'price_drop', 'Harga turun!',
           new.name || ' kini hanya Rp' || to_char(new_eff, 'FM999G999G999'), '/products/' || new.slug
    from (
      select user_id from public.wishlists where product_id = new.id
      union
      select user_id from public.stock_alerts where product_id = new.id and type = 'price_drop'
    ) u;
  end if;
  return new;
end $$;

-- 5.10 Riwayat status order + notifikasi + sold_count
create or replace function public.handle_order_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare label text;
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status, note, created_by)
    values (new.id, new.status, case when new.status = 'cancelled' then new.cancel_reason end, auth.uid());

    label := case new.status
      when 'pending_payment' then 'Menunggu pembayaran'
      when 'paid' then 'Pembayaran berhasil'
      when 'processing' then 'Pesanan diproses'
      when 'packed' then 'Pesanan dikemas'
      when 'shipped' then 'Pesanan dikirim'
      when 'in_transit' then 'Dalam perjalanan'
      when 'delivered' then 'Pesanan diterima'
      when 'cancelled' then 'Pesanan dibatalkan' end;

    if new.user_id is not null then
      insert into public.notifications (user_id, type, title, message, link)
      values (new.user_id, 'order_status', 'Status pesanan: ' || label,
              'Pesanan ' || new.order_number || ' - ' || label, '/account/orders/' || new.order_number);
    end if;

    -- sold_count: bertambah saat order keluar dari pending_payment (bukan cancel)
    if (tg_op = 'INSERT' and new.status not in ('pending_payment','cancelled'))
       or (tg_op = 'UPDATE' and old.status = 'pending_payment' and new.status <> 'cancelled') then
      update public.products p set sold_count = p.sold_count + s.q
      from (select product_id, sum(quantity)::int q from public.order_items where order_id = new.id and product_id is not null group by product_id) s
      where p.id = s.product_id;
    end if;
    if tg_op = 'UPDATE' and new.status = 'cancelled' and old.status not in ('pending_payment','cancelled') then
      update public.products p set sold_count = greatest(p.sold_count - s.q, 0)
      from (select product_id, sum(quantity)::int q from public.order_items where order_id = new.id and product_id is not null group by product_id) s
      where p.id = s.product_id;
    end if;
  end if;
  return new;
end $$;

-- 5.11 Harga + info flash sale untuk satu varian
create or replace function public.variant_price(p_variant uuid, p_qty integer)
returns table (unit_price integer, flash_item_id uuid)
language plpgsql security definer set search_path = public as $$
declare v record; fi record; normal_price integer;
begin
  select v1.price_override, p.base_price, p.discount_price, p.id as pid
    into v from public.product_variants v1 join public.products p on p.id = v1.product_id
   where v1.id = p_variant;
  if not found then raise exception 'Varian tidak ditemukan'; end if;

  normal_price := coalesce(v.price_override, v.base_price);
  if v.discount_price is not null and v.discount_price < normal_price then
    normal_price := v.discount_price;
  end if;

  select i.id, i.sale_price into fi
    from public.flash_sale_items i join public.flash_sales s on s.id = i.flash_sale_id
   where i.product_id = v.pid and s.is_active and now() between s.start_at and s.end_at
     and i.stock_limit - i.sold >= p_qty
   order by i.sale_price limit 1 for update of i;

  if found and fi.sale_price < normal_price then
    return query select fi.sale_price, fi.id;
  else
    return query select normal_price, null::uuid;
  end if;
end $$;

-- 5.12 create_order: ATOMIC. Hanya boleh dipanggil dari server (service_role),
--      karena ongkir dihitung di API route backend.
create or replace function public.create_order(
  p_user_id uuid,
  p_address jsonb,
  p_courier text,
  p_service text,
  p_shipping_cost integer,
  p_estimated_days text,
  p_payment_method public.payment_method,
  p_voucher_code text default null,
  p_notes text default null,
  p_cart_item_ids uuid[] default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_cart uuid; v_order uuid; v_number text; r record; pr record;
  v_subtotal integer := 0; v_discount integer := 0; v_count integer := 0;
  v_voucher public.vouchers%rowtype; v_used uuid[] := '{}'; k text; v_email text;
begin
  if p_user_id is null then raise exception 'Pengguna tidak valid.'; end if;
  if p_shipping_cost is null or p_shipping_cost < 0 then raise exception 'Ongkos kirim tidak valid.'; end if;
  foreach k in array array['recipient_name','phone','province','city','district','subdistrict','postal_code','full_address'] loop
    if coalesce(trim(p_address->>k), '') = '' then raise exception 'Alamat tidak lengkap (%).', k; end if;
  end loop;

  select id into v_cart from public.carts where user_id = p_user_id;
  if v_cart is null then raise exception 'Keranjang kosong.'; end if;
  select email into v_email from public.profiles where id = p_user_id;

  v_number := 'BL' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || lpad(nextval('public.order_number_seq')::text, 5, '0');
  insert into public.orders (order_number, user_id, customer_email, address, subtotal, discount_amount, shipping_cost, total,
                             notes, payment_due_at)
  values (v_number, p_user_id, v_email, p_address, 0, 0, p_shipping_cost, p_shipping_cost, p_notes, now() + interval '24 hours')
  returning id into v_order;

  perform set_config('app.stock_reason', 'order_created', true);
  perform set_config('app.stock_ref', v_order::text, true);

  -- Kunci baris varian (urut by id agar tidak deadlock) lalu validasi + kurangi stok
  for r in
    select ci.id as ci_id, ci.quantity, v.id as vid, v.stock, v.product_id, p.name as pname, p.is_active,
           p.cost_price, c.name as cname, s.eu, s.us, s.uk,
           (select image_url from public.product_images pi where pi.product_id = p.id
              order by (pi.color_id = v.color_id) desc nulls last, pi.is_primary desc, pi.sort_order limit 1) as img
      from public.cart_items ci
      join public.product_variants v on v.id = ci.variant_id
      join public.products p on p.id = v.product_id
      join public.colors c on c.id = v.color_id
      join public.shoe_sizes s on s.id = v.size_id
     where ci.cart_id = v_cart and not ci.saved_for_later
       and (p_cart_item_ids is null or ci.id = any(p_cart_item_ids))
     order by v.id
       for update of v
  loop
    if not r.is_active then raise exception 'Produk "%" sudah tidak tersedia.', r.pname; end if;
    if r.stock < r.quantity then
      raise exception 'Stok "%" ukuran EU % tidak mencukupi (tersisa %).', r.pname, r.eu, r.stock;
    end if;
    select * into pr from public.variant_price(r.vid, r.quantity);

    update public.product_variants set stock = stock - r.quantity where id = r.vid;
    if pr.flash_item_id is not null then
      update public.flash_sale_items set sold = sold + r.quantity where id = pr.flash_item_id;
    end if;

    insert into public.order_items (order_id, product_id, variant_id, flash_sale_item_id, product_name, product_image,
                                    color_name, size_label, unit_price, unit_cost, quantity)
    values (v_order, r.product_id, r.vid, pr.flash_item_id, r.pname, r.img, r.cname,
            'EU ' || r.eu || ' / US ' || r.us || ' / UK ' || r.uk, pr.unit_price, r.cost_price, r.quantity);

    v_subtotal := v_subtotal + pr.unit_price * r.quantity;
    v_count := v_count + 1;
    v_used := v_used || r.ci_id;
  end loop;

  if v_count = 0 then raise exception 'Tidak ada item untuk di-checkout.'; end if;

  -- Voucher (divalidasi ulang di database)
  if p_voucher_code is not null and trim(p_voucher_code) <> '' then
    select * into v_voucher from public.vouchers where upper(code) = upper(trim(p_voucher_code)) for update;
    if not found or not v_voucher.is_active then raise exception 'Kode voucher tidak valid.'; end if;
    if v_voucher.start_at is not null and now() < v_voucher.start_at then raise exception 'Voucher belum berlaku.'; end if;
    if v_voucher.end_at is not null and now() > v_voucher.end_at then raise exception 'Voucher sudah kedaluwarsa.'; end if;
    if v_voucher.usage_limit is not null and v_voucher.used_count >= v_voucher.usage_limit then raise exception 'Kuota voucher sudah habis.'; end if;
    if v_subtotal < v_voucher.min_purchase then raise exception 'Minimal belanja untuk voucher ini Rp%.', to_char(v_voucher.min_purchase, 'FM999G999G999'); end if;
    if exists (select 1 from public.voucher_usages where voucher_id = v_voucher.id and user_id = p_user_id) then
      raise exception 'Voucher ini sudah pernah kamu gunakan.';
    end if;
    if v_voucher.type = 'percent' then
      v_discount := floor(v_subtotal * v_voucher.value / 100.0)::int;
      if v_voucher.max_discount is not null then v_discount := least(v_discount, v_voucher.max_discount); end if;
    else
      v_discount := v_voucher.value;
    end if;
    v_discount := least(v_discount, v_subtotal);
    update public.vouchers set used_count = used_count + 1 where id = v_voucher.id;
    insert into public.voucher_usages (voucher_id, user_id, order_id, discount_amount)
    values (v_voucher.id, p_user_id, v_order, v_discount);
  end if;

  update public.orders set
    subtotal = v_subtotal, discount_amount = v_discount,
    total = v_subtotal - v_discount + p_shipping_cost,
    voucher_id = case when v_discount > 0 or v_voucher.id is not null then v_voucher.id end
  where id = v_order;

  insert into public.payments (order_id, method, status, amount)
  values (v_order, p_payment_method, 'pending', v_subtotal - v_discount + p_shipping_cost);
  insert into public.shipping (order_id, courier, service, estimated_days, shipping_cost)
  values (v_order, p_courier, p_service, p_estimated_days, p_shipping_cost);

  -- COD langsung diproses
  if p_payment_method = 'cod' then
    update public.orders set status = 'processing' where id = v_order;
  end if;

  delete from public.cart_items where id = any(v_used);
  perform set_config('app.stock_reason', '', true);
  perform set_config('app.stock_ref', '', true);
  return v_order;
end $$;

-- 5.13 Pembatalan internal (kembalikan stok, kuota voucher, flash sale)
create or replace function public._cancel_order_internal(p_order uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare o public.orders%rowtype; r record;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'Pesanan tidak ditemukan.'; end if;
  if o.status = 'cancelled' then return; end if;

  perform set_config('app.stock_reason', 'order_cancelled', true);
  perform set_config('app.stock_ref', p_order::text, true);

  for r in select * from public.order_items where order_id = p_order and variant_id is not null order by variant_id loop
    update public.product_variants set stock = stock + r.quantity where id = r.variant_id;
    if r.flash_sale_item_id is not null then
      update public.flash_sale_items set sold = greatest(sold - r.quantity, 0) where id = r.flash_sale_item_id;
    end if;
  end loop;

  if exists (select 1 from public.voucher_usages where order_id = p_order) then
    update public.vouchers set used_count = greatest(used_count - 1, 0)
     where id = (select voucher_id from public.voucher_usages where order_id = p_order);
    delete from public.voucher_usages where order_id = p_order;
  end if;

  update public.payments set status = case when status = 'paid' then 'refunded'::public.payment_status else 'cancelled'::public.payment_status end
   where order_id = p_order;
  update public.orders set
    status = 'cancelled', cancelled_at = now(), cancel_reason = p_reason,
    payment_status = case when payment_status = 'paid' then 'refunded'::public.payment_status else 'cancelled'::public.payment_status end
  where id = p_order;

  perform set_config('app.stock_reason', '', true);
  perform set_config('app.stock_ref', '', true);
end $$;

-- 5.14 cancel_order: dipanggil user login (customer hanya saat pending_payment; admin kapan saja sebelum selesai)
create or replace function public.cancel_order(p_order_id uuid, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
declare o public.orders%rowtype;
begin
  select * into o from public.orders where id = p_order_id;
  if not found then raise exception 'Pesanan tidak ditemukan.'; end if;
  if public.is_admin() then
    if o.status in ('delivered','cancelled') then raise exception 'Pesanan tidak dapat dibatalkan.'; end if;
  elsif o.user_id = auth.uid() then
    if o.status <> 'pending_payment' then
      raise exception 'Pesanan yang sudah dibayar hanya bisa dibatalkan oleh admin. Hubungi customer service.';
    end if;
  else
    raise exception 'Anda tidak memiliki akses ke pesanan ini.';
  end if;
  perform public._cancel_order_internal(p_order_id, coalesce(p_reason, 'Dibatalkan oleh pengguna'));
end $$;

-- 5.15 Batalkan otomatis order kedaluwarsa (panggil via cron / API route dengan service_role)
create or replace function public.expire_unpaid_orders() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0;
begin
  for r in select id from public.orders
            where status = 'pending_payment' and payment_due_at is not null and payment_due_at < now() loop
    perform public._cancel_order_internal(r.id, 'Batas waktu pembayaran habis');
    n := n + 1;
  end loop;
  return n;
end $$;

-- 5.16 Statistik admin
create or replace function public.admin_dashboard_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Akses ditolak.'; end if;
  return jsonb_build_object(
    'total_revenue', coalesce((select sum(total) from public.orders where status not in ('pending_payment','cancelled')), 0),
    'total_transactions', (select count(*) from public.payments where status = 'paid'),
    'total_orders', (select count(*) from public.orders),
    'total_products', (select count(*) from public.products),
    'total_customers', (select count(*) from public.profiles where role = 'customer'),
    'pending_payment_orders', (select count(*) from public.orders where status = 'pending_payment'),
    'processing_orders', (select count(*) from public.orders where status in ('paid','processing','packed')),
    'low_stock_count', (select count(*) from public.product_variants where stock <= low_stock_threshold)
  );
end $$;

create or replace function public.admin_sales_series(p_period text, p_from timestamptz, p_to timestamptz)
returns table (bucket date, orders bigint, revenue bigint, profit bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Akses ditolak.'; end if;
  if p_period not in ('day','week','month') then raise exception 'Periode tidak valid.'; end if;
  return query
    select date_trunc(p_period, o.created_at at time zone 'Asia/Jakarta')::date,
           count(*), sum(o.total)::bigint,
           sum(o.subtotal - o.discount_amount - coalesce(c.cost, 0))::bigint
      from public.orders o
      left join lateral (select sum(unit_cost * quantity) as cost from public.order_items where order_id = o.id) c on true
     where o.status not in ('pending_payment','cancelled') and o.created_at between p_from and p_to
     group by 1 order by 1;
end $$;

create or replace function public.admin_top_products(p_limit integer, p_from timestamptz, p_to timestamptz)
returns table (product_id uuid, product_name text, qty bigint, revenue bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Akses ditolak.'; end if;
  return query
    select oi.product_id, max(oi.product_name), sum(oi.quantity)::bigint, sum(oi.unit_price * oi.quantity)::bigint
      from public.order_items oi join public.orders o on o.id = oi.order_id
     where o.status not in ('pending_payment','cancelled') and o.created_at between p_from and p_to
     group by oi.product_id order by 3 desc limit p_limit;
end $$;

-- Hak eksekusi
revoke execute on function public.create_order(uuid, jsonb, text, text, integer, text, public.payment_method, text, text, uuid[]) from public, anon, authenticated;
grant  execute on function public.create_order(uuid, jsonb, text, text, integer, text, public.payment_method, text, text, uuid[]) to service_role;
revoke execute on function public._cancel_order_internal(uuid, text) from public, anon, authenticated;
revoke execute on function public.expire_unpaid_orders() from public, anon, authenticated;
grant  execute on function public.expire_unpaid_orders() to service_role;
revoke execute on function public.variant_price(uuid, integer) from public, anon, authenticated;
grant  execute on function public.cancel_order(uuid, text) to authenticated;
grant  execute on function public.admin_dashboard_stats() to authenticated;
grant  execute on function public.admin_sales_series(text, timestamptz, timestamptz) to authenticated;
grant  execute on function public.admin_top_products(integer, timestamptz, timestamptz) to authenticated;

-- ---------------------------------------------------------------------
-- 6. TRIGGERS
-- ---------------------------------------------------------------------
-- updated_at untuk semua tabel yang punya kolomnya
do $$
declare t text;
begin
  for t in select table_name from information_schema.columns
            where table_schema = 'public' and column_name = 'updated_at'
              and table_name in (select tablename from pg_tables where schemaname = 'public')
  loop
    execute format('drop trigger if exists trg_set_updated_at on public.%I', t);
    execute format('create trigger trg_set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists trg_protect_profile on public.profiles;
create trigger trg_protect_profile before update on public.profiles
  for each row execute function public.protect_profile_fields();

drop trigger if exists trg_single_default_address on public.addresses;
create trigger trg_single_default_address before insert or update of is_default on public.addresses
  for each row when (new.is_default) execute function public.ensure_single_default_address();

drop trigger if exists trg_refresh_rating on public.reviews;
create trigger trg_refresh_rating after insert or update or delete on public.reviews
  for each row execute function public.refresh_product_rating();

drop trigger if exists trg_log_stock on public.product_variants;
create trigger trg_log_stock after update of stock on public.product_variants
  for each row execute function public.log_stock_change();

drop trigger if exists trg_back_in_stock on public.product_variants;
create trigger trg_back_in_stock after update of stock on public.product_variants
  for each row execute function public.notify_back_in_stock();

drop trigger if exists trg_price_drop on public.products;
create trigger trg_price_drop after update of base_price, discount_price on public.products
  for each row execute function public.notify_price_drop();

drop trigger if exists trg_order_status on public.orders;
create trigger trg_order_status after insert or update of status on public.orders
  for each row execute function public.handle_order_status_change();

-- Backfill: user yang sudah ada sebelum trigger dibuat
insert into public.profiles (id, email, full_name)
select id, email, coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name') from auth.users
on conflict (id) do nothing;
insert into public.carts (user_id) select id from public.profiles on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------
-- 7. VIEWS
-- ---------------------------------------------------------------------
create or replace view public.v_low_stock with (security_invoker = true) as
select v.id as variant_id, v.sku, v.stock, v.low_stock_threshold,
       p.id as product_id, p.name as product_name, c.name as color_name, s.eu as size_eu
  from public.product_variants v
  join public.products p on p.id = v.product_id
  join public.colors c on c.id = v.color_id
  join public.shoe_sizes s on s.id = v.size_id
 where v.stock <= v.low_stock_threshold;

-- Review publik + nama depan penulis (tanpa membuka tabel profiles)
create or replace view public.reviews_public as
select r.id, r.product_id, r.rating, r.comment, r.photos, r.is_verified_purchase, r.created_at,
       coalesce(nullif(split_part(coalesce(p.full_name, ''), ' ', 1), ''), 'Pelanggan') as author_name
  from public.reviews r join public.profiles p on p.id = r.user_id
 where r.status = 'published';
grant select on public.reviews_public to anon, authenticated;

-- ---------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (aktif di SEMUA tabel)
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "admin_all" on public.%I', t);
    execute format('create policy "admin_all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- 8.1 Katalog publik (baca saja)
do $$
declare t text;
begin
  foreach t in array array['categories','brands','products','colors','shoe_sizes','product_images','product_variants','flash_sale_items','site_settings'] loop
    execute format('drop policy if exists "public_read" on public.%I', t);
    execute format('create policy "public_read" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

drop policy if exists "public_read_active" on public.flash_sales;
create policy "public_read_active" on public.flash_sales for select to anon, authenticated using (is_active);
drop policy if exists "public_read_active" on public.banners;
create policy "public_read_active" on public.banners for select to anon, authenticated
  using (is_active and (start_at is null or start_at <= now()) and (end_at is null or end_at >= now()));
drop policy if exists "public_read_active" on public.vouchers;
create policy "public_read_active" on public.vouchers for select to anon, authenticated
  using (is_active and (start_at is null or start_at <= now()) and (end_at is null or end_at >= now()));
drop policy if exists "public_read_active" on public.faqs;
create policy "public_read_active" on public.faqs for select to anon, authenticated using (is_active);

-- 8.2 Profil
drop policy if exists "own_select" on public.profiles;
create policy "own_select" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "own_update" on public.profiles;
create policy "own_update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- 8.3 Data milik user (CRUD)
do $$
declare t text;
begin
  foreach t in array array['addresses','wishlists','stock_alerts'] loop
    execute format('drop policy if exists "own_all" on public.%I', t);
    execute format('create policy "own_all" on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

drop policy if exists "own_all" on public.carts;
create policy "own_all" on public.carts for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own_all" on public.cart_items;
create policy "own_all" on public.cart_items for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

-- Notifikasi: baca & tandai dibaca / hapus
drop policy if exists "own_select" on public.notifications;
create policy "own_select" on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "own_update" on public.notifications;
create policy "own_update" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own_delete" on public.notifications;
create policy "own_delete" on public.notifications for delete to authenticated using (user_id = auth.uid());

-- 8.4 Order & turunannya: customer hanya baca miliknya (tulis lewat RPC / server)
drop policy if exists "own_select" on public.orders;
create policy "own_select" on public.orders for select to authenticated using (user_id = auth.uid());
do $$
declare t text;
begin
  foreach t in array array['order_items','order_status_history','payments','shipping'] loop
    execute format('drop policy if exists "own_select" on public.%I', t);
    execute format('create policy "own_select" on public.%I for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()))', t);
  end loop;
end $$;
drop policy if exists "own_select" on public.voucher_usages;
create policy "own_select" on public.voucher_usages for select to authenticated using (user_id = auth.uid());

-- 8.5 Review: publik baca published; customer tulis hanya untuk order yang sudah diterima
drop policy if exists "public_read_published" on public.reviews;
create policy "public_read_published" on public.reviews for select to anon, authenticated using (status = 'published');
drop policy if exists "own_select" on public.reviews;
create policy "own_select" on public.reviews for select to authenticated using (user_id = auth.uid());
drop policy if exists "own_insert" on public.reviews;
create policy "own_insert" on public.reviews for insert to authenticated
  with check (
    user_id = auth.uid() and status = 'published'
    and exists (
      select 1 from public.orders o join public.order_items oi on oi.order_id = o.id
       where o.id = order_id and o.user_id = auth.uid() and o.status = 'delivered' and oi.product_id = reviews.product_id
    )
  );
drop policy if exists "own_update" on public.reviews;
create policy "own_update" on public.reviews for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and status = 'published');
drop policy if exists "own_delete" on public.reviews;
create policy "own_delete" on public.reviews for delete to authenticated using (user_id = auth.uid());

-- 8.6 Live chat
drop policy if exists "own_select" on public.chat_conversations;
create policy "own_select" on public.chat_conversations for select to authenticated using (user_id = auth.uid());
drop policy if exists "own_insert" on public.chat_conversations;
create policy "own_insert" on public.chat_conversations for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "own_select" on public.chat_messages;
create policy "own_select" on public.chat_messages for select to authenticated
  using (exists (select 1 from public.chat_conversations c where c.id = conversation_id and c.user_id = auth.uid()));
drop policy if exists "own_insert" on public.chat_messages;
create policy "own_insert" on public.chat_messages for insert to authenticated
  with check (sender_id = auth.uid() and is_from_admin = false
    and exists (select 1 from public.chat_conversations c where c.id = conversation_id and c.user_id = auth.uid()));

-- newsletter_subscribers & contact_messages: tulis lewat API route (service_role, ada rate limit); hanya admin yang bisa baca.

-- Realtime (notifikasi + chat)
do $$
declare t text;
begin
  foreach t in array array['notifications','chat_messages','chat_conversations'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null; when undefined_object then null;
    end;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 9. STORAGE BUCKETS + POLICIES
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-images', 'product-images', true,  5242880, array['image/jpeg','image/png','image/webp']),
  ('avatars',        'avatars',        true,  2097152, array['image/jpeg','image/png','image/webp']),
  ('review-photos',  'review-photos',  true,  3145728, array['image/jpeg','image/png','image/webp']),
  ('payment-proofs', 'payment-proofs', false, 3145728, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Struktur path untuk bucket milik user: {user_id}/nama-file.ext
drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read" on storage.objects for select using (bucket_id = 'product-images');
drop policy if exists "product_images_admin_write" on storage.objects;
create policy "product_images_admin_write" on storage.objects for all to authenticated
  using (bucket_id = 'product-images' and public.is_admin()) with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects for select using (bucket_id = 'avatars');
drop policy if exists "avatars_own_write" on storage.objects;
create policy "avatars_own_write" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "review_photos_public_read" on storage.objects;
create policy "review_photos_public_read" on storage.objects for select using (bucket_id = 'review-photos');
drop policy if exists "review_photos_own_write" on storage.objects;
create policy "review_photos_own_write" on storage.objects for all to authenticated
  using (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "payment_proofs_own_write" on storage.objects;
create policy "payment_proofs_own_write" on storage.objects for insert to authenticated
  with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "payment_proofs_own_read" on storage.objects;
create policy "payment_proofs_own_read" on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists "payment_proofs_admin_delete" on storage.objects;
create policy "payment_proofs_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'payment-proofs' and public.is_admin());

-- ---------------------------------------------------------------------
-- 10. SEED DATA
-- ---------------------------------------------------------------------
insert into public.categories (name, slug, image_url, sort_order) values
  ('Sneakers','sneakers','/images/categories/sneakers.svg',1),
  ('Running Shoes','running-shoes','/images/categories/running-shoes.svg',2),
  ('Basketball Shoes','basketball-shoes','/images/categories/basketball-shoes.svg',3),
  ('Casual Shoes','casual-shoes','/images/categories/casual-shoes.svg',4),
  ('Formal Shoes','formal-shoes','/images/categories/formal-shoes.svg',5),
  ('Sports Shoes','sports-shoes','/images/categories/sports-shoes.svg',6),
  ('Sandals','sandals','/images/categories/sandals.svg',7)
on conflict (slug) do nothing;

insert into public.brands (name, slug, logo_url) values
  ('Black Love Originals','black-love-originals','/images/brands/black-love-originals.svg'),
  ('Velocity','velocity','/images/brands/velocity.svg'),
  ('Urban Stride','urban-stride','/images/brands/urban-stride.svg'),
  ('Northline','northline','/images/brands/northline.svg'),
  ('Atlas Footwear','atlas-footwear','/images/brands/atlas-footwear.svg'),
  ('Monarch','monarch','/images/brands/monarch.svg'),
  ('Kinetic','kinetic','/images/brands/kinetic.svg'),
  ('Solace','solace','/images/brands/solace.svg')
on conflict (slug) do nothing;

insert into public.colors (name, hex_code) values
  ('Hitam','#111111'),('Putih','#FFFFFF'),('Abu-abu','#808080'),
  ('Merah Marun','#6B1E2E'),('Navy','#1F2A44'),('Cokelat','#5B3A29')
on conflict (name) do nothing;

insert into public.shoe_sizes (eu, us, uk) values
  (36,4.5,3.5),(37,5,4),(38,5.5,5),(39,6.5,6),(40,7,6.5),(41,8,7),
  (42,8.5,7.5),(43,9.5,8.5),(44,10,9),(45,11,10),(46,12,11)
on conflict (eu) do nothing;

-- 20 produk contoh (nama model fiktif; ganti sesuai katalog asli)
insert into public.products (name, slug, sku, description, material, brand_id, category_id, gender,
                             base_price, discount_price, cost_price, is_new_arrival, is_best_seller, is_featured, sold_count)
select t.name,
       lower(regexp_replace(t.name, '[^a-zA-Z0-9]+', '-', 'g')),
       'BL-' || lpad(t.idx::text, 3, '0'),
       t.name || ' - sepatu berkualitas dengan desain minimalis dan kenyamanan sepanjang hari. Cocok untuk aktivitas harian maupun gaya urban.',
       t.material, b.id, c.id, t.gender::public.gender_type,
       t.base_price, t.discount_price, (t.base_price * 0.55)::int, t.is_new, t.is_best, t.is_feat, t.sold
from (values
  (1,'Noir Classic Low','black-love-originals','sneakers','unisex','Kulit sintetis premium',1299000,null,true,false,true,0),
  (2,'Noir High Top','black-love-originals','sneakers','unisex','Kanvas tebal',1099000,899000,false,true,false,184),
  (3,'Eclipse Runner','velocity','running-shoes','men','Mesh breathable',1599000,null,true,false,true,12),
  (4,'Eclipse Runner W','velocity','running-shoes','women','Mesh breathable',1599000,1299000,false,true,false,141),
  (5,'Sprint Pro 2','velocity','running-shoes','unisex','Knit ringan',1899000,null,true,false,false,5),
  (6,'Court Master','kinetic','basketball-shoes','men','Kulit & mesh',1799000,1499000,false,true,true,203),
  (7,'Dunk Shadow','kinetic','basketball-shoes','men','Kulit sintetis',1699000,null,false,false,false,66),
  (8,'Urban Walk','urban-stride','casual-shoes','unisex','Suede',899000,749000,false,true,false,257),
  (9,'Urban Loafer','urban-stride','casual-shoes','men','Kulit sapi',1199000,null,true,false,false,18),
  (10,'Street Lite','urban-stride','sneakers','women','Kanvas & karet',799000,599000,false,false,true,92),
  (11,'Heritage Oxford','monarch','formal-shoes','men','Kulit sapi asli',2199000,null,false,true,true,77),
  (12,'Heritage Derby','monarch','formal-shoes','men','Kulit sapi asli',2099000,1799000,false,false,false,43),
  (13,'Royal Pump','monarch','formal-shoes','women','Kulit sintetis',1399000,null,true,false,false,9),
  (14,'Trail Force','northline','sports-shoes','men','Mesh & TPU',1699000,null,false,false,false,31),
  (15,'Gym Trainer X','northline','sports-shoes','unisex','Mesh & karet',1299000,1099000,false,true,false,118),
  (16,'Peak Hiker','atlas-footwear','sports-shoes','unisex','Kulit tahan air',1899000,null,true,false,true,14),
  (17,'Calm Slide','solace','sandals','unisex','EVA lembut',399000,299000,false,true,false,320),
  (18,'Calm Strap','solace','sandals','women','Kulit & karet',549000,null,true,false,false,21),
  (19,'Kids Dash','atlas-footwear','sneakers','kids','Mesh & karet',599000,499000,false,false,false,54),
  (20,'Retro 88','black-love-originals','sneakers','unisex','Suede & nilon',1499000,null,true,false,true,27)
) as t(idx, name, brand_slug, cat_slug, gender, material, base_price, discount_price, is_new, is_best, is_feat, sold)
join public.brands b on b.slug = t.brand_slug
join public.categories c on c.slug = t.cat_slug
on conflict (slug) do nothing;

-- Varian: 2 warna x ukuran EU 39-44 per produk seed
insert into public.product_variants (product_id, color_id, size_id, sku, stock, low_stock_threshold)
select p.id, c.id, s.id,
       p.sku || '-' || upper(left(c.name, 3)) || '-' || s.eu,
       ((substring(p.sku from 4)::int * 5 + s.eu * 3) % 17),
       4
from public.products p
join (select id, name, row_number() over (order by name) rn from public.colors) c
  on c.rn in ((substring(p.sku from 4)::int % 6) + 1, ((substring(p.sku from 4)::int + 2) % 6) + 1)
join public.shoe_sizes s on s.eu between 39 and 44
where p.sku like 'BL-%'
on conflict do nothing;

-- Gambar placeholder: 2 foto per warna
insert into public.product_images (product_id, color_id, image_url, sort_order, is_primary)
select p.id, vc.color_id,
       '/images/products/' || lower(p.sku) || '-' || lower(replace(c.name, ' ', '-')) || '-' || n || '.svg',
       n, (n = 1)
from public.products p
join (select distinct product_id, color_id from public.product_variants) vc on vc.product_id = p.id
join public.colors c on c.id = vc.color_id
cross join generate_series(1, 2) n
where p.sku like 'BL-%'
  and not exists (select 1 from public.product_images pi where pi.product_id = p.id);

-- Voucher
insert into public.vouchers (code, description, type, value, min_purchase, max_discount, usage_limit, start_at, end_at) values
  ('BLACKLOVE10','Diskon 10% untuk semua produk','percent',10,500000,150000,1000, now(), now() + interval '90 days'),
  ('HEMAT50K','Potongan Rp50.000','fixed',50000,400000,null,500, now(), now() + interval '60 days'),
  ('NEWUSER15','Diskon 15% pelanggan baru','percent',15,300000,100000,null, now(), now() + interval '180 days')
on conflict (code) do nothing;

-- Flash sale (3 hari dari sekarang) dengan 4 produk
insert into public.flash_sales (name, start_at, end_at)
select 'Midnight Flash Sale', now(), now() + interval '3 days'
where not exists (select 1 from public.flash_sales where name = 'Midnight Flash Sale');

insert into public.flash_sale_items (flash_sale_id, product_id, sale_price, stock_limit)
select fs.id, p.id, (round(p.base_price * 0.7 / 1000) * 1000)::int, 50
from public.flash_sales fs join public.products p on p.sku in ('BL-001','BL-003','BL-011','BL-020')
where fs.name = 'Midnight Flash Sale'
on conflict do nothing;

-- Banner
insert into public.banners (title, subtitle, image_url, link_url, position, sort_order)
select * from (values
  ('Step Into the Dark','Koleksi terbaru BLACK LOVE telah tiba','/images/banners/banner-1.svg','/shop','hero',1),
  ('Midnight Flash Sale','Diskon hingga 30% - stok terbatas','/images/banners/banner-2.svg','/sale','hero',2),
  ('New Arrivals','Rilisan terbaru musim ini','/images/banners/banner-3.svg','/new-arrivals','hero',3)
) as b(title, subtitle, image_url, link_url, position, sort_order)
where not exists (select 1 from public.banners);

-- FAQ
insert into public.faqs (question, answer, sort_order)
select * from (values
  ('Bagaimana cara memesan?','Pilih produk, tentukan warna dan ukuran, tambahkan ke keranjang, lalu selesaikan checkout dan pembayaran.',1),
  ('Metode pembayaran apa saja yang tersedia?','Transfer bank, virtual account, QRIS, e-wallet, kartu kredit/debit, dan COD.',2),
  ('Berapa lama pengiriman?','Estimasi 2-7 hari kerja tergantung kurir dan lokasi tujuan.',3),
  ('Bagaimana cara melacak pesanan?','Buka Akun > Pesanan Saya, pilih pesanan, lalu lihat timeline dan nomor resi.',4),
  ('Apakah bisa menukar ukuran?','Bisa, maksimal 7 hari setelah barang diterima selama kondisi belum dipakai dan label lengkap.',5),
  ('Bagaimana kebijakan retur?','Retur diterima untuk barang cacat atau salah kirim dalam 7 hari setelah diterima.',6),
  ('Bagaimana memilih ukuran yang tepat?','Gunakan Size Guide dan fitur rekomendasi ukuran di halaman produk dengan memasukkan panjang kaki (cm).',7),
  ('Bagaimana menghubungi customer service?','Gunakan live chat, tombol WhatsApp, atau halaman Kontak. Layanan aktif setiap hari 09.00-21.00 WIB.',8)
) as f(question, answer, sort_order)
where not exists (select 1 from public.faqs);

-- Pengaturan situs
insert into public.site_settings (key, value) values
  ('store',   '{"name":"BLACK LOVE","tagline":"Step into the dark.","logo_url":"/logo-black.svg","address":"Jakarta, Indonesia","email":"hello@blacklove.id","phone":"+62 812-0000-0000"}'),
  ('whatsapp','{"number":"6281200000000","message":"Halo BLACK LOVE, saya ingin bertanya."}'),
  ('social',  '{"instagram":"https://instagram.com/blacklove","tiktok":"https://tiktok.com/@blacklove","facebook":"","youtube":""}'),
  ('bank_accounts','[{"bank":"BCA","account_number":"1234567890","account_name":"PT Black Love Indonesia"},{"bank":"Mandiri","account_number":"0987654321","account_name":"PT Black Love Indonesia"}]'),
  ('shipping','{"active_couriers":["jne","sicepat","jnt"],"free_shipping_min":1000000}'),
  ('policies','{"returns":"Retur dalam 7 hari untuk barang cacat atau salah kirim.","warranty":"Garansi 30 hari untuk cacat produksi."}')
on conflict (key) do nothing;

-- =====================================================================
-- JADIKAN AKUN ADMIN
-- 1) Register dulu di website (atau Supabase > Authentication > Users > Add user).
-- 2) Jalankan query berikut di SQL Editor (ganti email-nya):
--
--    update public.profiles set role = 'super_admin'
--    where id = (select id from auth.users where email = 'emailkamu@contoh.com');
--
-- =====================================================================

-- ---------------------------------------------------------------------
-- 11. LIVE CHAT: perbarui last_message_at saat ada pesan baru
-- ---------------------------------------------------------------------
create or replace function public.bump_conversation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.chat_conversations
     set last_message_at = now(), status = case when new.is_from_admin then status else 'open' end
   where id = new.conversation_id;
  return new;
end $$;
drop trigger if exists trg_bump_conversation on public.chat_messages;
create trigger trg_bump_conversation after insert on public.chat_messages for each row execute function public.bump_conversation();
