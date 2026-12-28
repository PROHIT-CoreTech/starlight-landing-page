-- ============================================================================
-- Starlight Displays — Supabase + Postgres Schema, RLS Policies & Storage
-- Hardened per Supabase security guidelines (private schema for definer helper,
-- explicit TO roles, immutable search_path, strict RLS on all public tables).
-- ============================================================================

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Helper for updated_at timestamps (fixed search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Admin allowlist (links Supabase Auth users who may manage content)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Keep SECURITY DEFINER helper in non-exposed `private` schema
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null and exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

drop policy if exists "Admins can view admin_users" on public.admin_users;
create policy "Admins can view admin_users"
  on public.admin_users
  for select
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- 2. Products
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  category text not null check (category in ('architectural', 'displays', 'led')),
  image_url text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_category_order_idx
  on public.products (category, sort_order, created_at);

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

drop policy if exists "Public can read published products" on public.products;
drop policy if exists "Anon can read published products" on public.products;
create policy "Anon can read published products"
  on public.products
  for select
  to anon
  using (is_published = true);

drop policy if exists "Authenticated can read products" on public.products;
create policy "Authenticated can read products"
  on public.products
  for select
  to authenticated
  using (is_published = true or (select private.is_admin()));

drop policy if exists "Admins insert products" on public.products;
create policy "Admins insert products"
  on public.products
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "Admins update products" on public.products;
create policy "Admins update products"
  on public.products
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins delete products" on public.products;
create policy "Admins delete products"
  on public.products
  for delete
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- 3. Client Reviews & Wordmarks
-- ----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'WORDMARK' check (type in ('WORDMARK', 'TESTIMONIAL')),
  name text not null,
  company text not null default '',
  quote text not null default '',
  logo_url text not null default '',
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reviews_type_order_idx
  on public.reviews (type, sort_order, created_at);

drop trigger if exists reviews_set_updated_at on public.reviews;
create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

alter table public.reviews enable row level security;

drop policy if exists "Public can read published reviews" on public.reviews;
drop policy if exists "Anon can read published reviews" on public.reviews;
create policy "Anon can read published reviews"
  on public.reviews
  for select
  to anon
  using (is_published = true);

drop policy if exists "Authenticated can read reviews" on public.reviews;
create policy "Authenticated can read reviews"
  on public.reviews
  for select
  to authenticated
  using (is_published = true or (select private.is_admin()));

drop policy if exists "Admins insert reviews" on public.reviews;
create policy "Admins insert reviews"
  on public.reviews
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "Admins update reviews" on public.reviews;
create policy "Admins update reviews"
  on public.reviews
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins delete reviews" on public.reviews;
create policy "Admins delete reviews"
  on public.reviews
  for delete
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- 4. Photo Gallery & Hero Media
-- ----------------------------------------------------------------------------
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  section text not null default 'GALLERY' check (section in ('HERO', 'GALLERY', 'INDUSTRY')),
  title text not null,
  alt_text text not null default '',
  image_url text not null,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gallery_section_order_idx
  on public.gallery_items (section, sort_order, created_at);

drop trigger if exists gallery_items_set_updated_at on public.gallery_items;
create trigger gallery_items_set_updated_at
  before update on public.gallery_items
  for each row execute function public.set_updated_at();

alter table public.gallery_items enable row level security;

drop policy if exists "Public can read published gallery items" on public.gallery_items;
drop policy if exists "Anon can read published gallery items" on public.gallery_items;
create policy "Anon can read published gallery items"
  on public.gallery_items
  for select
  to anon
  using (is_published = true);

drop policy if exists "Authenticated can read gallery items" on public.gallery_items;
create policy "Authenticated can read gallery items"
  on public.gallery_items
  for select
  to authenticated
  using (is_published = true or (select private.is_admin()));

drop policy if exists "Admins insert gallery items" on public.gallery_items;
create policy "Admins insert gallery items"
  on public.gallery_items
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "Admins update gallery items" on public.gallery_items;
create policy "Admins update gallery items"
  on public.gallery_items
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins delete gallery items" on public.gallery_items;
create policy "Admins delete gallery items"
  on public.gallery_items
  for delete
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- 5. Project Enquiries (public submit, admin-only read/update/delete)
-- ----------------------------------------------------------------------------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  industry text not null,
  sign_quantity text not null check (sign_quantity in ('1-20', '20-100', '100+')),
  name text not null,
  phone text not null,
  email text not null,
  city text not null,
  brief text not null default '' check (char_length(brief) <= 1000),
  status text not null default 'NEW' check (status in ('NEW', 'CONTACTED', 'QUOTED', 'CLOSED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists enquiries_status_created_idx
  on public.enquiries (status, created_at desc);

drop trigger if exists enquiries_set_updated_at on public.enquiries;
create trigger enquiries_set_updated_at
  before update on public.enquiries
  for each row execute function public.set_updated_at();

alter table public.enquiries enable row level security;

drop policy if exists "Anyone can submit an enquiry" on public.enquiries;
create policy "Anyone can submit an enquiry"
  on public.enquiries
  for insert
  to anon, authenticated
  with check (status = 'NEW');

drop policy if exists "Admins read enquiries" on public.enquiries;
create policy "Admins read enquiries"
  on public.enquiries
  for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "Admins update enquiries" on public.enquiries;
create policy "Admins update enquiries"
  on public.enquiries
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins delete enquiries" on public.enquiries;
create policy "Admins delete enquiries"
  on public.enquiries
  for delete
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- 6. Storage Bucket for Product & Gallery Images
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'starlight-media',
  'starlight-media',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view starlight media" on storage.objects;
create policy "Public can view starlight media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'starlight-media');

drop policy if exists "Admins upload starlight media" on storage.objects;
create policy "Admins upload starlight media"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'starlight-media' and (select private.is_admin()));

drop policy if exists "Admins update starlight media" on storage.objects;
create policy "Admins update starlight media"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'starlight-media' and (select private.is_admin()))
  with check (bucket_id = 'starlight-media' and (select private.is_admin()));

drop policy if exists "Admins delete starlight media" on storage.objects;
create policy "Admins delete starlight media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'starlight-media' and (select private.is_admin()));
