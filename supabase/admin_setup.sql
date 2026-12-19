-- ZedCart Admin Setup Migration
-- Run this SQL once in Supabase Dashboard -> SQL Editor

-- 0. Helper trigger to keep updated_at current (safe if already created by schema.sql)
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. Admin Users table (users cannot self-promote; only SQL Editor / service role can write)
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can check own admin status" ON public.admin_users;
CREATE POLICY "Users can check own admin status"
  ON public.admin_users FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- 2. Helper function to verify admin role inside RLS policies
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$;

-- 2b. Safe check whether any admin exists yet (returns boolean only; no user data exposed)
CREATE OR REPLACE FUNCTION public.admin_exists()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users);
$$;

REVOKE ALL ON FUNCTION public.admin_exists() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_exists() TO anon, authenticated;

-- 2c. One-time initial admin claim (permanently locks itself once the first admin exists)
CREATE OR REPLACE FUNCTION public.claim_initial_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Serialize concurrent calls so only one user can ever claim the initial admin slot
  LOCK TABLE public.admin_users IN EXCLUSIVE MODE;

  IF EXISTS (SELECT 1 FROM public.admin_users) THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.admin_users (user_id)
  VALUES (auth.uid())
  ON CONFLICT (user_id) DO NOTHING;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_initial_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_initial_admin() TO authenticated;

-- 3. Grant initial admin access to your account email (if it already exists in Authentication -> Users)
INSERT INTO public.admin_users (user_id)
SELECT id FROM auth.users WHERE LOWER(email) = 'chembemulila89@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

-- 4. Store Products table (readable by all shoppers, writable only by admins)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (char_length(slug) BETWEEN 1 AND 120),
  brand TEXT NOT NULL CHECK (char_length(brand) BETWEEN 1 AND 80),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 140),
  category TEXT NOT NULL CHECK (category IN ('phones', 'home', 'fashion', 'solar')),
  category_label TEXT NOT NULL CHECK (char_length(category_label) BETWEEN 1 AND 80),
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  original_price NUMERIC(12, 2) CHECK (original_price IS NULL OR original_price >= 0),
  badge_text TEXT CHECK (badge_text IS NULL OR char_length(badge_text) <= 40),
  is_hot_deal BOOLEAN NOT NULL DEFAULT FALSE,
  rating NUMERIC(2, 1) NOT NULL DEFAULT 5.0 CHECK (rating BETWEEN 0 AND 5),
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  warranty TEXT NOT NULL DEFAULT '12-Month Local Warranty' CHECK (char_length(warranty) <= 120),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  variants JSONB NOT NULL DEFAULT '[{"label":"Standard"}]'::jsonb,
  image_path TEXT CHECK (image_path IS NULL OR char_length(image_path) <= 400),
  image_bucket TEXT CHECK (image_bucket IS NULL OR image_bucket IN ('product-images', 'app-files')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);

DROP TRIGGER IF EXISTS set_products_updated_at ON public.products;
CREATE TRIGGER set_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view products" ON public.products;
CREATE POLICY "Anyone can view products"
  ON public.products FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
CREATE POLICY "Admins can insert products"
  ON public.products FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update products" ON public.products;
CREATE POLICY "Admins can update products"
  ON public.products FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
CREATE POLICY "Admins can delete products"
  ON public.products FOR DELETE TO authenticated
  USING (public.is_admin());

-- 5. Allow admins to view, update, and delete all customer orders
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
CREATE POLICY "Admins can view all orders"
  ON public.orders FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update all orders" ON public.orders;
CREATE POLICY "Admins can update all orders"
  ON public.orders FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete all orders" ON public.orders;
CREATE POLICY "Admins can delete all orders"
  ON public.orders FOR DELETE TO authenticated
  USING (public.is_admin());

-- 6. Public product-images storage bucket (viewable by all shoppers, writable only by admins)
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
CREATE POLICY "Public can view product images"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
CREATE POLICY "Admins can upload product images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
CREATE POLICY "Admins can update product images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete product images" ON storage.objects;
CREATE POLICY "Admins can delete product images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin());

-- 7. Storefront Content Settings (Categories, Deals, Track Order, Sell, Help)
CREATE TABLE IF NOT EXISTS public.site_settings (
  key TEXT PRIMARY KEY CHECK (char_length(key) BETWEEN 1 AND 60),
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER set_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view site settings" ON public.site_settings;
CREATE POLICY "Anyone can view site settings"
  ON public.site_settings FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins can insert site settings" ON public.site_settings;
CREATE POLICY "Admins can insert site settings"
  ON public.site_settings FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update site settings" ON public.site_settings;
CREATE POLICY "Admins can update site settings"
  ON public.site_settings FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete site settings" ON public.site_settings;
CREATE POLICY "Admins can delete site settings"
  ON public.site_settings FOR DELETE TO authenticated
  USING (public.is_admin());

-- 8. Merchant Onboarding Requests (Sell on ZedCart)
CREATE TABLE IF NOT EXISTS public.merchant_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  business_name TEXT NOT NULL CHECK (char_length(trim(business_name)) BETWEEN 2 AND 120),
  category TEXT NOT NULL CHECK (char_length(trim(category)) BETWEEN 2 AND 80),
  phone TEXT NOT NULL CHECK (char_length(trim(phone)) BETWEEN 7 AND 30),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'approved', 'declined')),
  admin_notes TEXT NOT NULL DEFAULT '' CHECK (char_length(admin_notes) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_merchant_requests_updated_at ON public.merchant_requests;
CREATE TRIGGER set_merchant_requests_updated_at
  BEFORE UPDATE ON public.merchant_requests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.merchant_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can submit merchant requests" ON public.merchant_requests;
CREATE POLICY "Anyone can submit merchant requests"
  ON public.merchant_requests FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'pending'
    AND admin_notes = ''
    AND (user_id IS NULL OR user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Admins can view merchant requests" ON public.merchant_requests;
CREATE POLICY "Admins can view merchant requests"
  ON public.merchant_requests FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update merchant requests" ON public.merchant_requests;
CREATE POLICY "Admins can update merchant requests"
  ON public.merchant_requests FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete merchant requests" ON public.merchant_requests;
CREATE POLICY "Admins can delete merchant requests"
  ON public.merchant_requests FOR DELETE TO authenticated
  USING (public.is_admin());

-- 9. Admin moderation policy for customer product reviews (applied when table exists)
DO $$
BEGIN
  IF to_regclass('public.product_reviews') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "Admins can delete product reviews" ON public.product_reviews';
    EXECUTE 'CREATE POLICY "Admins can delete product reviews" ON public.product_reviews FOR DELETE TO authenticated USING (public.is_admin())';
  END IF;
END $$;


