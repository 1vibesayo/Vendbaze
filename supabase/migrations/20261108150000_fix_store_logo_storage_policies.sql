
-- Check whether the authenticated user owns the store
-- associated with a logo storage path.
CREATE OR REPLACE FUNCTION public.can_manage_store_logo(object_name TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.stores
    WHERE id::TEXT = (storage.foldername(object_name))[1]
      AND merchant_id = auth.uid()
  );
$$;

-- Restrict execution to authenticated users.
REVOKE ALL ON FUNCTION public.can_manage_store_logo(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_manage_store_logo(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.can_manage_store_logo(TEXT) TO authenticated;

-- Allow store owners to upload logos.
DROP POLICY IF EXISTS "Store owners can upload store logos"
ON storage.objects;

CREATE POLICY "Store owners can upload store logos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'store-logos'
  AND public.can_manage_store_logo(name)
);

-- Allow store owners to update their logo files.
DROP POLICY IF EXISTS "Store owners can update store logos"
ON storage.objects;

CREATE POLICY "Store owners can update store logos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'store-logos'
  AND public.can_manage_store_logo(name)
)
WITH CHECK (
  bucket_id = 'store-logos'
  AND public.can_manage_store_logo(name)
);

-- Allow store owners to delete their logo files.
DROP POLICY IF EXISTS "Store owners can delete store logos"
ON storage.objects;

CREATE POLICY "Store owners can delete store logos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'store-logos'
  AND public.can_manage_store_logo(name)
);
