-- ============================================================================
-- Starlight Displays — Optional Initial Seed Data
-- Run AFTER schema.sql in Supabase Dashboard -> SQL Editor
-- ============================================================================

insert into public.products (title, subtitle, category, image_url, sort_order, is_published)
values
  ('Module Plus Indoor', 'Modular interior wayfinding', 'architectural', 'assets/product-module-plus-indoor.png', 1, true),
  ('Module Plus Outdoor', 'Exterior signage systems', 'architectural', 'assets/product-module-plus-outdoor.png', 2, true),
  ('Strato', 'Flat modular sign systems', 'architectural', 'assets/product-strato.png', 3, true),
  ('I-Sign Fix', 'Refined fixed wall signage', 'architectural', 'assets/product-i-sign-fix.png', 4, true),
  ('I-Sign Display', 'Versatile poster displays', 'displays', 'assets/product-i-sign-display.png', 5, true),
  ('Totem', 'Freestanding direction & identity', 'architectural', 'assets/product-totem.png', 6, true),
  ('Lightbox', 'Illuminated brand displays', 'displays', 'assets/product-lightbox.png', 7, true),
  ('Illuminated Exit Signs', 'Clear, visible safety signage', 'led', 'assets/product-exit-signs.png', 8, true);

insert into public.reviews (type, name, company, quote, sort_order, is_published)
values
  ('WORDMARK', 'Client 01', 'Client 01', '', 1, true),
  ('WORDMARK', 'Client 02', 'Client 02', '', 2, true),
  ('WORDMARK', 'Client 03', 'Client 03', '', 3, true),
  ('WORDMARK', 'Client 04', 'Client 04', '', 4, true),
  ('WORDMARK', 'Client 05', 'Client 05', '', 5, true),
  ('WORDMARK', 'Client 06', 'Client 06', '', 6, true),
  ('WORDMARK', 'Client 07', 'Client 07', '', 7, true),
  ('WORDMARK', 'Client 08', 'Client 08', '', 8, true),
  ('WORDMARK', 'Client 09', 'Client 09', '', 9, true),
  ('WORDMARK', 'Client 10', 'Client 10', '', 10, true),
  ('WORDMARK', 'Client 11', 'Client 11', '', 11, true),
  ('WORDMARK', 'Client 12', 'Client 12', '', 12, true),
  ('WORDMARK', 'Client 13', 'Client 13', '', 13, true);

insert into public.gallery_items (section, title, alt_text, image_url, sort_order, is_published)
values
  ('HERO', 'Main Atrium Wayfinding', 'Modern architectural atrium staircase with a Starlight wayfinding monolith', 'assets/hero-image.png', 1, true),
  ('INDUSTRY', 'Healthcare Corridor', 'Bright contemporary hospital corridor with warm oak panelling, pale terrazzo floor, and overhead wayfinding sign', 'assets/industry-healthcare.png', 1, true);

-- After creating your first admin user in Supabase Dashboard -> Authentication -> Users,
-- grant admin access by running (replace email with your actual admin email):
--
-- insert into public.admin_users (user_id, email)
-- select id, email from auth.users where email = 'admin@starlightdisplays.in'
-- on conflict (user_id) do nothing;
