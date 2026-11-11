
-- Create the stores table
CREATE TABLE public.stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  merchant_id UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE,

  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  logo_url TEXT,

  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'suspended')),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT stores_name_length_check
    CHECK (char_length(trim(name)) BETWEEN 2 AND 80),

  CONSTRAINT stores_slug_format_check
    CHECK (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$')
);

-- Index stores by merchant
CREATE INDEX stores_merchant_id_idx
  ON public.stores(merchant_id);

-- Automatically update updated_at
CREATE TRIGGER set_stores_updated_at
BEFORE UPDATE ON public.stores
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- Enable Row Level Security
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;

-- Grant authenticated merchants access
GRANT SELECT, INSERT, UPDATE, DELETE
ON public.stores TO authenticated;

-- Merchants can view their own stores
CREATE POLICY "Merchants can view their own stores"
ON public.stores
FOR SELECT
TO authenticated
USING (merchant_id = (SELECT auth.uid()));

-- Merchants can create stores for themselves
CREATE POLICY "Merchants can create their own stores"
ON public.stores
FOR INSERT
TO authenticated
WITH CHECK (merchant_id = (SELECT auth.uid()));

-- Merchants can update their own stores
CREATE POLICY "Merchants can update their own stores"
ON public.stores
FOR UPDATE
TO authenticated
USING (merchant_id = (SELECT auth.uid()))
WITH CHECK (merchant_id = (SELECT auth.uid()));

-- Merchants can delete their own stores
CREATE POLICY "Merchants can delete their own stores"
ON public.stores
FOR DELETE
TO authenticated
USING (merchant_id = (SELECT auth.uid()));

-- Enforce subscription store limits at database level
CREATE OR REPLACE FUNCTION public.enforce_store_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  store_limit INTEGER;
  current_store_count INTEGER;
BEGIN
  -- Serialize store creation for each merchant
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(NEW.merchant_id::TEXT, 0)
  );

  -- Get the merchant's active plan limit
  SELECT plans.max_stores
  INTO store_limit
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

  IF store_limit IS NULL THEN
    RAISE EXCEPTION
      'An active subscription is required to create a store.'
      USING ERRCODE = 'P0001';
  END IF;

  -- Count existing stores
  SELECT COUNT(*)::INTEGER
  INTO current_store_count
  FROM public.stores
  WHERE merchant_id = NEW.merchant_id;

  IF current_store_count >= store_limit THEN
    RAISE EXCEPTION
      'Your subscription allows a maximum of % store(s). Upgrade your plan to create another store.',
      store_limit
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

-- Apply limit enforcement before every store insertion
CREATE TRIGGER enforce_store_limit_before_insert
BEFORE INSERT ON public.stores
FOR EACH ROW
EXECUTE FUNCTION public.enforce_store_limit();

-- Only the database trigger owner should execute this function
REVOKE ALL ON FUNCTION public.enforce_store_limit() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_store_limit() FROM anon;
REVOKE ALL ON FUNCTION public.enforce_store_limit() FROM authenticated;
