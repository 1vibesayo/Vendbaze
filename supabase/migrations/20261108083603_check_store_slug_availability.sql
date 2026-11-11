
CREATE OR REPLACE FUNCTION public.is_store_slug_available(
  requested_slug TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  normalized_slug TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  normalized_slug := lower(trim(requested_slug));

  IF normalized_slug !~ '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$' THEN
    RETURN FALSE;
  END IF;

  IF normalized_slug = ANY (ARRAY[
    'www', 'admin', 'api', 'app', 'auth',
    'dashboard', 'login', 'signup', 'sign-up',
    'verify-email', 'subscriptions', 'checkout',
    'support', 'help', 'blog', 'pricing',
    'about', 'contact', 'legal', 'terms',
    'privacy', 'status', 'mail', 'ftp',
    'cdn', 'static', 'assets'
  ]) THEN
    RETURN FALSE;
  END IF;

  RETURN NOT EXISTS (
    SELECT 1
    FROM public.stores
    WHERE slug = normalized_slug
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_store_slug_available(TEXT)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_store_slug_available(TEXT)
TO authenticated;
