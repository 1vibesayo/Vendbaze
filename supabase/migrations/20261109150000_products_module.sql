
-- =========================================================
-- VENDBAZE PRODUCTS MODULE
-- Supports physical and digital products.
-- =========================================================

-- Add product limits to existing subscription plans.
-- NULL means unlimited. Zero means the plan is not configured.
ALTER TABLE public.subscription_plans
ADD COLUMN IF NOT EXISTS max_products INTEGER DEFAULT 0;

-- Configure limits using common plan identifiers.
-- Review the verification query below after migration.
UPDATE public.subscription_plans
SET max_products = CASE
  WHEN lower(coalesce(
    to_jsonb(subscription_plans)->>'slug',
    to_jsonb(subscription_plans)->>'name',
    to_jsonb(subscription_plans)->>'code',
    ''
  )) = 'free' THEN 10
  WHEN lower(coalesce(
    to_jsonb(subscription_plans)->>'slug',
    to_jsonb(subscription_plans)->>'name',
    to_jsonb(subscription_plans)->>'code',
    ''
  )) = 'starter' THEN 100
  WHEN lower(coalesce(
    to_jsonb(subscription_plans)->>'slug',
    to_jsonb(subscription_plans)->>'name',
    to_jsonb(subscription_plans)->>'code',
    ''
  )) = 'growth' THEN NULL
  ELSE max_products
END;

-- Product categories belong to a store.
CREATE TABLE IF NOT EXISTS public.product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  merchant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT product_categories_name_length
    CHECK (char_length(trim(name)) BETWEEN 1 AND 60),
  CONSTRAINT product_categories_store_name_unique
    UNIQUE (store_id, name),
  CONSTRAINT product_categories_id_store_unique
    UNIQUE (id, store_id)
);

CREATE INDEX IF NOT EXISTS product_categories_store_idx
ON public.product_categories(store_id);

-- Main products table.
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  merchant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,

  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  product_type TEXT NOT NULL DEFAULT 'physical'
    CHECK (product_type IN ('physical', 'digital')),

  category_id UUID,
  tags TEXT[] NOT NULL DEFAULT '{}',

  price NUMERIC(14,2) NOT NULL DEFAULT 0,
  sale_price NUMERIC(14,2),

  sku TEXT,
  stock_quantity INTEGER,
  track_inventory BOOLEAN NOT NULL DEFAULT true,
  allow_backorders BOOLEAN NOT NULL DEFAULT false,

  weight NUMERIC(10,3),
  weight_unit TEXT NOT NULL DEFAULT 'kg'
    CHECK (weight_unit IN ('kg', 'g', 'lb', 'oz')),

  image_urls TEXT[] NOT NULL DEFAULT '{}',

  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'archived')),

  is_featured BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT products_name_length
    CHECK (char_length(trim(name)) BETWEEN 1 AND 160),

  CONSTRAINT products_slug_unique_per_store
    UNIQUE (store_id, slug),

  CONSTRAINT products_price_nonnegative
    CHECK (price >= 0),

  CONSTRAINT products_sale_price_valid
    CHECK (sale_price IS NULL OR (sale_price >= 0 AND sale_price < price)),

  CONSTRAINT products_stock_nonnegative
    CHECK (stock_quantity IS NULL OR stock_quantity >= 0),

  CONSTRAINT products_weight_nonnegative
    CHECK (weight IS NULL OR weight >= 0),

  CONSTRAINT products_category_store_fk
    FOREIGN KEY (category_id, store_id)
    REFERENCES public.product_categories(id, store_id)
    ON DELETE SET NULL (category_id),

  CONSTRAINT products_physical_inventory
    CHECK (
      product_type = 'digital'
      OR (stock_quantity IS NOT NULL OR track_inventory = false)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS products_store_sku_unique
ON public.products(store_id, lower(sku))
WHERE sku IS NOT NULL AND trim(sku) <> '';

CREATE INDEX IF NOT EXISTS products_store_idx
ON public.products(store_id);

CREATE INDEX IF NOT EXISTS products_merchant_idx
ON public.products(merchant_id);

CREATE INDEX IF NOT EXISTS products_store_status_idx
ON public.products(store_id, status);

CREATE INDEX IF NOT EXISTS products_store_type_idx
ON public.products(store_id, product_type);

-- Physical product variants, such as size and colour.
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sku TEXT,
  price NUMERIC(14,2),
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  options JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT product_variants_price_nonnegative
    CHECK (price IS NULL OR price >= 0),

  CONSTRAINT product_variants_stock_nonnegative
    CHECK (stock_quantity >= 0)
);

CREATE INDEX IF NOT EXISTS product_variants_product_idx
ON public.product_variants(product_id);

-- Private downloadable files for digital products.
-- Only storage paths and metadata are stored here.
CREATE TABLE IF NOT EXISTS public.product_digital_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  file_size BIGINT NOT NULL DEFAULT 0,
  mime_type TEXT,
  download_limit INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT digital_file_size_nonnegative CHECK (file_size >= 0),
  CONSTRAINT digital_file_download_limit_positive
    CHECK (download_limit IS NULL OR download_limit > 0)
);

CREATE INDEX IF NOT EXISTS product_digital_files_product_idx
ON public.product_digital_files(product_id);

-- Automatically update updated_at.
DROP TRIGGER IF EXISTS set_products_updated_at ON public.products;
CREATE TRIGGER set_products_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_product_variants_updated_at ON public.product_variants;
CREATE TRIGGER set_product_variants_updated_at
BEFORE UPDATE ON public.product_variants
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Check store ownership and enforce plan product limits.
CREATE OR REPLACE FUNCTION public.enforce_product_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  plan_product_limit INTEGER;
  active_plan_id UUID;
  current_product_count INTEGER;
BEGIN
  -- Verify the store belongs to the merchant.
  IF NOT EXISTS (
    SELECT 1
    FROM public.stores
    WHERE id = NEW.store_id
      AND merchant_id = NEW.merchant_id
  ) THEN
    RAISE EXCEPTION 'You do not have permission to add products to this store.'
      USING ERRCODE = '42501';
  END IF;

  -- Only enforce the limit when creating a product.
  IF TG_OP = 'INSERT' THEN
    SELECT subscriptions.plan_id, plans.max_products
    INTO active_plan_id, plan_product_limit
    FROM public.merchant_subscriptions AS subscriptions
    JOIN public.subscription_plans AS plans
      ON plans.id = subscriptions.plan_id
    WHERE subscriptions.merchant_id = NEW.merchant_id
      AND subscriptions.status = 'active'
      AND (
        subscriptions.payment_grace_period_ends_at IS NULL
        OR subscriptions.payment_grace_period_ends_at > now()
      )
    ORDER BY subscriptions.updated_at DESC
    LIMIT 1;

    IF active_plan_id IS NULL THEN
      RAISE EXCEPTION 'An active subscription is required to add products.'
        USING ERRCODE = 'P0001';
    END IF;

    IF plan_product_limit = 0 THEN
      RAISE EXCEPTION 'Product limit is not configured for your subscription plan.'
        USING ERRCODE = 'P0001';
    END IF;

    IF plan_product_limit IS NOT NULL THEN
      SELECT count(*)::INTEGER
      INTO current_product_count
      FROM public.products
      WHERE store_id = NEW.store_id;

      IF current_product_count >= plan_product_limit THEN
        RAISE EXCEPTION
          'Your plan allows a maximum of % products. Upgrade your plan to add more.',
          plan_product_limit
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_product_limit_before_insert ON public.products;
CREATE TRIGGER enforce_product_limit_before_insert
BEFORE INSERT ON public.products
FOR EACH ROW EXECUTE FUNCTION public.enforce_product_limit();

REVOKE ALL ON FUNCTION public.enforce_product_limit() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_product_limit() FROM anon;
REVOKE ALL ON FUNCTION public.enforce_product_limit() FROM authenticated;

-- Enable RLS.
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_digital_files ENABLE ROW LEVEL SECURITY;

-- Table permissions.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_variants TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_digital_files TO authenticated;

-- Categories: merchant owns the store.
CREATE POLICY "Merchants manage their product categories"
ON public.product_categories
FOR ALL TO authenticated
USING (
  merchant_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id = product_categories.store_id
      AND stores.merchant_id = (SELECT auth.uid())
  )
)
WITH CHECK (
  merchant_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id = product_categories.store_id
      AND stores.merchant_id = (SELECT auth.uid())
  )
);

-- Products: merchant owns the store.
CREATE POLICY "Merchants manage their products"
ON public.products
FOR ALL TO authenticated
USING (
  merchant_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id = products.store_id
      AND stores.merchant_id = (SELECT auth.uid())
  )
)
WITH CHECK (
  merchant_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id = products.store_id
      AND stores.merchant_id = (SELECT auth.uid())
  )
);

-- Variants: access through the parent product.
CREATE POLICY "Merchants manage product variants"
ON public.product_variants
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.products
    WHERE products.id = product_variants.product_id
      AND products.store_id = product_variants.store_id
      AND products.merchant_id = (SELECT auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.products
    WHERE products.id = product_variants.product_id
      AND products.store_id = product_variants.store_id
      AND products.merchant_id = (SELECT auth.uid())
  )
);

-- Digital file metadata: access through the parent product.
CREATE POLICY "Merchants manage digital product files"
ON public.product_digital_files
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.products
    WHERE products.id = product_digital_files.product_id
      AND products.store_id = product_digital_files.store_id
      AND products.merchant_id = (SELECT auth.uid())
      AND products.product_type = 'digital'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.products
    WHERE products.id = product_digital_files.product_id
      AND products.store_id = product_digital_files.store_id
      AND products.merchant_id = (SELECT auth.uid())
      AND products.product_type = 'digital'
  )
);

-- Storage buckets.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg','image/png','image/webp','image/avif']
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'digital-product-files',
  'digital-product-files',
  false,
  104857600,
  ARRAY[
    'application/pdf',
    'application/zip',
    'application/x-zip-compressed',
    'application/epub+zip',
    'audio/mpeg',
    'audio/mp4',
    'audio/wav',
    'video/mp4',
    'video/webm',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- Product image access: store ID is the first folder.
CREATE POLICY "Merchants upload product images"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id::TEXT = (storage.foldername(name))[1]
      AND stores.merchant_id = (SELECT auth.uid())
  )
);

CREATE POLICY "Merchants update product images"
ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'product-images'
  AND EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id::TEXT = (storage.foldername(name))[1]
      AND stores.merchant_id = (SELECT auth.uid())
  )
)
WITH CHECK (
  bucket_id = 'product-images'
  AND EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id::TEXT = (storage.foldername(name))[1]
      AND stores.merchant_id = (SELECT auth.uid())
  )
);

CREATE POLICY "Merchants delete product images"
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'product-images'
  AND EXISTS (
    SELECT 1 FROM public.stores
    WHERE stores.id::TEXT = (storage.foldername(name))[1]
      AND stores.merchant_id = (SELECT auth.uid())
  )
);

-- Digital file access: path format is store_id/product_id/filename.
CREATE POLICY "Merchants upload digital product files"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'digital-product-files'
  AND EXISTS (
    SELECT 1
    FROM public.products
    WHERE products.id::TEXT = (storage.foldername(name))[2]
      AND products.store_id::TEXT = (storage.foldername(name))[1]
      AND products.merchant_id = (SELECT auth.uid())
      AND products.product_type = 'digital'
  )
);

CREATE POLICY "Merchants read digital product files"
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'digital-product-files'
  AND EXISTS (
    SELECT 1
    FROM public.products
    WHERE products.id::TEXT = (storage.foldername(name))[2]
      AND products.store_id::TEXT = (storage.foldername(name))[1]
      AND products.merchant_id = (SELECT auth.uid())
      AND products.product_type = 'digital'
  )
);

CREATE POLICY "Merchants update digital product files"
ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'digital-product-files'
  AND EXISTS (
    SELECT 1
    FROM public.products
    WHERE products.id::TEXT = (storage.foldername(name))[2]
      AND products.store_id::TEXT = (storage.foldername(name))[1]
      AND products.merchant_id = (SELECT auth.uid())
      AND products.product_type = 'digital'
  )
)
WITH CHECK (
  bucket_id = 'digital-product-files'
  AND EXISTS (
    SELECT 1
    FROM public.products
    WHERE products.id::TEXT = (storage.foldername(name))[2]
      AND products.store_id::TEXT = (storage.foldername(name))[1]
      AND products.merchant_id = (SELECT auth.uid())
      AND products.product_type = 'digital'
  )
);

CREATE POLICY "Merchants delete digital product files"
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'digital-product-files'
  AND EXISTS (
    SELECT 1
    FROM public.products
    WHERE products.id::TEXT = (storage.foldername(name))[2]
      AND products.store_id::TEXT = (storage.foldername(name))[1]
      AND products.merchant_id = (SELECT auth.uid())
      AND products.product_type = 'digital'
  )
);

-- Check plan limits after migration.
SELECT
  to_jsonb(subscription_plans)->>'slug' AS plan_slug,
  to_jsonb(subscription_plans)->>'name' AS plan_name,
  max_products
FROM public.subscription_plans
ORDER BY 1, 2;
