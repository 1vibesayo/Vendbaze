
-- =========================================================
-- VENDBAZE: STORE GENERAL SETTINGS
-- Adds store details, social links and store preferences.
-- Creates secure Supabase Storage access for store logos.
-- =========================================================

-- 1. Add general settings columns to stores

ALTER TABLE public.stores
ADD COLUMN IF NOT EXISTS tagline TEXT,
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS category TEXT,
ADD COLUMN IF NOT EXISTS address TEXT,

-- Social media
ADD COLUMN IF NOT EXISTS facebook_url TEXT,
ADD COLUMN IF NOT EXISTS instagram_url TEXT,
ADD COLUMN IF NOT EXISTS x_url TEXT,
ADD COLUMN IF NOT EXISTS snapchat_url TEXT,
ADD COLUMN IF NOT EXISTS tiktok_url TEXT,

-- Store defaults
ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'NGN',
ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Africa/Lagos',
ADD COLUMN IF NOT EXISTS unit_system TEXT NOT NULL DEFAULT 'metric',
ADD COLUMN IF NOT EXISTS weight_unit TEXT NOT NULL DEFAULT 'kg';

-- 2. Validate measurement preferences

ALTER TABLE public.stores
DROP CONSTRAINT IF EXISTS stores_unit_system_check;

ALTER TABLE public.stores
ADD CONSTRAINT stores_unit_system_check
CHECK (unit_system IN ('metric', 'imperial'));

ALTER TABLE public.stores
DROP CONSTRAINT IF EXISTS stores_weight_unit_check;

ALTER TABLE public.stores
ADD CONSTRAINT stores_weight_unit_check
CHECK (
  (
    unit_system = 'metric'
    AND weight_unit IN ('kg', 'g')
  )
  OR
  (
    unit_system = 'imperial'
    AND weight_unit IN ('lb', 'oz')
  )
);

-- 3. Create public store logos bucket

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'store-logos',
  'store-logos',
  TRUE,
  5242880,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/svg+xml'
  ]
)
ON CONFLICT (id)
DO UPDATE SET
  public = TRUE,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/svg+xml'
  ];

-- 4. Allow public access to store logos

DROP POLICY IF EXISTS "Public can view store logos"
ON storage.objects;

CREATE POLICY "Public can view store logos"
ON storage.objects
FOR SELECT
TO public
USING (
  bucket_id = 'store-logos'
);

-- 5. Allow store owners to upload logos

DROP POLICY IF EXISTS "Store owners can upload logos"
ON storage.objects;

CREATE POLICY "Store owners can upload logos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'store-logos'
  AND EXISTS (
    SELECT 1
    FROM public.stores
    WHERE stores.id::TEXT = (storage.foldername(name))[1]
      AND stores.merchant_id = (SELECT auth.uid())
  )
);

-- 6. Allow store owners to update their logos

DROP POLICY IF EXISTS "Store owners can update logos"
ON storage.objects;

CREATE POLICY "Store owners can update logos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'store-logos'
  AND EXISTS (
    SELECT 1
    FROM public.stores
    WHERE stores.id::TEXT = (storage.foldername(name))[1]
      AND stores.merchant_id = (SELECT auth.uid())
  )
)
WITH CHECK (
  bucket_id = 'store-logos'
  AND EXISTS (
    SELECT 1
    FROM public.stores
    WHERE stores.id::TEXT = (storage.foldername(name))[1]
      AND stores.merchant_id = (SELECT auth.uid())
  )
);

-- 7. Allow store owners to delete their logos

DROP POLICY IF EXISTS "Store owners can delete logos"
ON storage.objects;

CREATE POLICY "Store owners can delete logos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'store-logos'
  AND EXISTS (
    SELECT 1
    FROM public.stores
    WHERE stores.id::TEXT = (storage.foldername(name))[1]
      AND stores.merchant_id = (SELECT auth.uid())
  )
);
