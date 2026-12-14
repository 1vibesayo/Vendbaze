-- Vendbaze dashboard settings: checkout preferences, store staff and custom domains.

ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS whatsapp_checkout_message text,
  ADD COLUMN IF NOT EXISTS whatsapp_checkout_button_label text NOT NULL DEFAULT 'Order via WhatsApp',
  ADD COLUMN IF NOT EXISTS checkout_collect_name boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS checkout_collect_email boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS checkout_collect_address boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS custom_domain text,
  ADD COLUMN IF NOT EXISTS custom_domain_status text NOT NULL DEFAULT 'disconnected',
  ADD COLUMN IF NOT EXISTS cloudflare_custom_hostname_id text,
  ADD COLUMN IF NOT EXISTS custom_domain_verification jsonb;

ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS stores_custom_domain_status_check;
ALTER TABLE public.stores
  ADD CONSTRAINT stores_custom_domain_status_check
  CHECK (custom_domain_status IN ('disconnected', 'pending', 'active', 'error'));

CREATE UNIQUE INDEX IF NOT EXISTS stores_custom_domain_unique
  ON public.stores (lower(custom_domain))
  WHERE custom_domain IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS stores_cloudflare_hostname_unique
  ON public.stores (cloudflare_custom_hostname_id)
  WHERE cloudflare_custom_hostname_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.store_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'manager' CHECK (role IN ('admin', 'manager', 'staff')),
  status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'active', 'suspended')),
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(permissions) = 'object'),
  invited_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT store_members_store_user_unique UNIQUE (store_id, user_id),
  CONSTRAINT store_members_store_email_unique UNIQUE (store_id, email)
);

CREATE INDEX IF NOT EXISTS store_members_user_idx ON public.store_members(user_id);
CREATE INDEX IF NOT EXISTS store_members_store_idx ON public.store_members(store_id, created_at DESC);

ALTER TABLE public.store_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.store_members FROM anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.store_members TO authenticated;

CREATE POLICY "Store owners can view their store members"
  ON public.store_members FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.stores s
    WHERE s.id = store_members.store_id AND s.merchant_id = (SELECT auth.uid())
  ));

CREATE POLICY "Store owners can update their store members"
  ON public.store_members FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.stores s
    WHERE s.id = store_members.store_id AND s.merchant_id = (SELECT auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.stores s
    WHERE s.id = store_members.store_id AND s.merchant_id = (SELECT auth.uid())
  ));

CREATE POLICY "Store owners can remove their store members"
  ON public.store_members FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.stores s
    WHERE s.id = store_members.store_id AND s.merchant_id = (SELECT auth.uid())
  ));

CREATE TRIGGER set_store_members_updated_at
  BEFORE UPDATE ON public.store_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
