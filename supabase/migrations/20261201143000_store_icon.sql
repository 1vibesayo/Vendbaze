-- Optional storefront icon used as the browser favicon.
ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS store_icon_url TEXT;

COMMENT ON COLUMN public.stores.store_icon_url IS
  'Optional store favicon. When null, the storefront uses logo_url.';
