
-- Vendbaze product storage configuration.
-- Existing buckets are updated rather than duplicated.
-- Product images are public for storefront display.
-- Digital product files remain private.

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif'
  ]::text[]
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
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
    'audio/x-wav',
    'video/mp4',
    'video/webm',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]::text[]
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;


-- PRODUCT IMAGES

DROP POLICY IF EXISTS
  "Store owners can upload product images"
ON storage.objects;

CREATE POLICY
  "Store owners can upload product images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND EXISTS (
    SELECT 1
    FROM public.stores AS s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND s.merchant_id = (SELECT auth.uid())
  )
);


DROP POLICY IF EXISTS
  "Store owners can update product images"
ON storage.objects;

CREATE POLICY
  "Store owners can update product images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND EXISTS (
    SELECT 1
    FROM public.stores AS s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND s.merchant_id = (SELECT auth.uid())
  )
)
WITH CHECK (
  bucket_id = 'product-images'
  AND EXISTS (
    SELECT 1
    FROM public.stores AS s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND s.merchant_id = (SELECT auth.uid())
  )
);


DROP POLICY IF EXISTS
  "Store owners can delete product images"
ON storage.objects;

CREATE POLICY
  "Store owners can delete product images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND EXISTS (
    SELECT 1
    FROM public.stores AS s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND s.merchant_id = (SELECT auth.uid())
  )
);


-- PRIVATE DIGITAL PRODUCT FILES

DROP POLICY IF EXISTS
  "Store owners can upload digital product files"
ON storage.objects;

CREATE POLICY
  "Store owners can upload digital product files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'digital-product-files'
  AND EXISTS (
    SELECT 1
    FROM public.stores AS s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND s.merchant_id = (SELECT auth.uid())
  )
);


DROP POLICY IF EXISTS
  "Store owners can read digital product files"
ON storage.objects;

CREATE POLICY
  "Store owners can read digital product files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'digital-product-files'
  AND EXISTS (
    SELECT 1
    FROM public.stores AS s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND s.merchant_id = (SELECT auth.uid())
  )
);


DROP POLICY IF EXISTS
  "Store owners can update digital product files"
ON storage.objects;

CREATE POLICY
  "Store owners can update digital product files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'digital-product-files'
  AND EXISTS (
    SELECT 1
    FROM public.stores AS s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND s.merchant_id = (SELECT auth.uid())
  )
)
WITH CHECK (
  bucket_id = 'digital-product-files'
  AND EXISTS (
    SELECT 1
    FROM public.stores AS s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND s.merchant_id = (SELECT auth.uid())
  )
);


DROP POLICY IF EXISTS
  "Store owners can delete digital product files"
ON storage.objects;

CREATE POLICY
  "Store owners can delete digital product files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'digital-product-files'
  AND EXISTS (
    SELECT 1
    FROM public.stores AS s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND s.merchant_id = (SELECT auth.uid())
  )
);
