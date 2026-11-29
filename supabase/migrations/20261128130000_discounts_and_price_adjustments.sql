-- Vendbaze discounts and direct store-wide price adjustments.
-- Idempotent by design; safe to apply after the existing product migrations.

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS sale_price NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS sale_start_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sale_end_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS minimum_order INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS maximum_order INTEGER,
  ADD COLUMN IF NOT EXISTS allow_backorders BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS sale_price NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS track_inventory BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS options JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_sale_price_valid;
ALTER TABLE public.products ADD CONSTRAINT products_sale_price_valid
  CHECK (sale_price IS NULL OR sale_price >= 0);
DO $$ BEGIN
  ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_sale_price_valid
    CHECK (sale_price IS NULL OR sale_price >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.discount_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  merchant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage','fixed')),
  discount_value NUMERIC(14,2) NOT NULL CHECK (discount_value > 0),
  applies_to TEXT NOT NULL DEFAULT 'all' CHECK (applies_to IN ('all','selected')),
  product_ids UUID[] NOT NULL DEFAULT '{}',
  usage_limit INTEGER,
  usage_count INTEGER NOT NULL DEFAULT 0,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','scheduled','expired','draft','inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT discount_codes_code_store_unique UNIQUE (store_id, code),
  CONSTRAINT discount_codes_usage_valid CHECK (usage_limit IS NULL OR usage_limit > 0),
  CONSTRAINT discount_codes_percentage_valid CHECK (discount_type <> 'percentage' OR discount_value <= 100)
);
CREATE INDEX IF NOT EXISTS discount_codes_store_created_idx ON public.discount_codes(store_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.price_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  merchant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  adjustment_direction TEXT NOT NULL CHECK (adjustment_direction IN ('drop','increase')),
  adjustment_type TEXT NOT NULL CHECK (adjustment_type IN ('percentage','fixed')),
  adjustment_value NUMERIC(14,2) NOT NULL CHECK (adjustment_value > 0),
  status TEXT NOT NULL DEFAULT 'applied' CHECK (status IN ('applied','reverted')),
  affected_count INTEGER NOT NULL DEFAULT 0,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reverted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS price_adjustments_store_created_idx ON public.price_adjustments(store_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.price_adjustment_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  adjustment_id UUID NOT NULL REFERENCES public.price_adjustments(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('product','variant')),
  entity_id UUID NOT NULL,
  price_field TEXT NOT NULL CHECK (price_field IN ('price','sale_price')),
  old_price NUMERIC(14,2) NOT NULL,
  new_price NUMERIC(14,2) NOT NULL,
  restored_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (adjustment_id, entity_type, entity_id, price_field)
);
CREATE INDEX IF NOT EXISTS price_adjustment_items_adjustment_idx ON public.price_adjustment_items(adjustment_id);

ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_adjustment_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Merchants manage their discount codes" ON public.discount_codes;
CREATE POLICY "Merchants manage their discount codes" ON public.discount_codes
  FOR ALL TO authenticated USING (merchant_id = auth.uid()) WITH CHECK (
    merchant_id = auth.uid() AND EXISTS (
      SELECT 1 FROM public.stores s WHERE s.id = store_id AND s.merchant_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "Merchants view their price adjustments" ON public.price_adjustments;
CREATE POLICY "Merchants view their price adjustments" ON public.price_adjustments
  FOR SELECT TO authenticated USING (merchant_id = auth.uid());
DROP POLICY IF EXISTS "Merchants view their adjustment items" ON public.price_adjustment_items;
CREATE POLICY "Merchants view their adjustment items" ON public.price_adjustment_items
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.price_adjustments a WHERE a.id = adjustment_id AND a.merchant_id = auth.uid()
  ));

CREATE OR REPLACE FUNCTION public.apply_store_price_adjustment(
  p_store_id UUID,
  p_name TEXT,
  p_direction TEXT,
  p_type TEXT,
  p_value NUMERIC
) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_adjustment_id UUID;
  r RECORD;
  v_old NUMERIC(14,2);
  v_new NUMERIC(14,2);
  v_count INTEGER := 0;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_direction NOT IN ('drop','increase') OR p_type NOT IN ('percentage','fixed') OR p_value <= 0 THEN
    RAISE EXCEPTION 'Invalid adjustment details';
  END IF;
  IF p_type = 'percentage' AND p_value > 100 AND p_direction = 'drop' THEN
    RAISE EXCEPTION 'A percentage price drop cannot exceed 100%%';
  END IF;
  PERFORM 1 FROM public.stores WHERE id = p_store_id AND merchant_id = v_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Store not found or access denied'; END IF;

  INSERT INTO public.price_adjustments(store_id, merchant_id, name, adjustment_direction, adjustment_type, adjustment_value)
  VALUES (p_store_id, v_user, trim(p_name), p_direction, p_type, p_value)
  RETURNING id INTO v_adjustment_id;

  -- Each customer-visible price is adjusted independently. This includes parent product
  -- prices, variant prices, and any pre-existing sale prices.
  FOR r IN
    SELECT 'product'::TEXT AS entity_type, p.id AS entity_id, 'price'::TEXT AS price_field, p.price AS current_price
      FROM public.products p WHERE p.store_id = p_store_id
    UNION ALL
    SELECT 'product', p.id, 'sale_price', p.sale_price
      FROM public.products p WHERE p.store_id = p_store_id AND p.sale_price IS NOT NULL
    UNION ALL
    SELECT 'variant', v.id, 'price', v.price
      FROM public.product_variants v WHERE v.store_id = p_store_id AND v.price IS NOT NULL
    UNION ALL
    SELECT 'variant', v.id, 'sale_price', v.sale_price
      FROM public.product_variants v WHERE v.store_id = p_store_id AND v.sale_price IS NOT NULL
  LOOP
    v_old := r.current_price;
    IF p_type = 'percentage' THEN
      v_new := CASE WHEN p_direction = 'drop'
        THEN round(v_old * (1 - p_value / 100), 2)
        ELSE round(v_old * (1 + p_value / 100), 2) END;
    ELSE
      v_new := CASE WHEN p_direction = 'drop' THEN greatest(0, v_old - p_value)
        ELSE v_old + p_value END;
    END IF;
    v_new := greatest(0, v_new);

    INSERT INTO public.price_adjustment_items(adjustment_id, entity_type, entity_id, price_field, old_price, new_price)
    VALUES (v_adjustment_id, r.entity_type, r.entity_id, r.price_field, v_old, v_new);

    IF r.entity_type = 'product' AND r.price_field = 'price' THEN
      UPDATE public.products SET price = v_new WHERE id = r.entity_id AND store_id = p_store_id;
    ELSIF r.entity_type = 'product' THEN
      UPDATE public.products SET sale_price = v_new WHERE id = r.entity_id AND store_id = p_store_id;
    ELSIF r.price_field = 'price' THEN
      UPDATE public.product_variants SET price = v_new WHERE id = r.entity_id AND store_id = p_store_id;
    ELSE
      UPDATE public.product_variants SET sale_price = v_new WHERE id = r.entity_id AND store_id = p_store_id;
    END IF;
    v_count := v_count + 1;
  END LOOP;

  UPDATE public.price_adjustments SET affected_count = v_count WHERE id = v_adjustment_id;
  RETURN v_adjustment_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.revert_store_price_adjustment(p_adjustment_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_adjustment public.price_adjustments%ROWTYPE;
  r RECORD;
  v_current NUMERIC(14,2);
BEGIN
  SELECT * INTO v_adjustment FROM public.price_adjustments
  WHERE id = p_adjustment_id AND merchant_id = v_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Adjustment not found or access denied'; END IF;
  IF v_adjustment.status = 'reverted' THEN RAISE EXCEPTION 'This adjustment has already been reverted'; END IF;

  FOR r IN SELECT * FROM public.price_adjustment_items WHERE adjustment_id = p_adjustment_id ORDER BY created_at DESC FOR UPDATE LOOP
    IF r.entity_type = 'product' AND r.price_field = 'price' THEN
      SELECT price INTO v_current FROM public.products WHERE id = r.entity_id AND store_id = v_adjustment.store_id FOR UPDATE;
    ELSIF r.entity_type = 'product' THEN
      SELECT sale_price INTO v_current FROM public.products WHERE id = r.entity_id AND store_id = v_adjustment.store_id FOR UPDATE;
    ELSIF r.price_field = 'price' THEN
      SELECT price INTO v_current FROM public.product_variants WHERE id = r.entity_id AND store_id = v_adjustment.store_id FOR UPDATE;
    ELSE
      SELECT sale_price INTO v_current FROM public.product_variants WHERE id = r.entity_id AND store_id = v_adjustment.store_id FOR UPDATE;
    END IF;
    IF v_current IS DISTINCT FROM r.new_price THEN
      RAISE EXCEPTION 'A product price has changed since this adjustment. Resolve manual price changes before reverting.';
    END IF;
    IF r.entity_type = 'product' AND r.price_field = 'price' THEN
      UPDATE public.products SET price = r.old_price WHERE id = r.entity_id;
    ELSIF r.entity_type = 'product' THEN
      UPDATE public.products SET sale_price = r.old_price WHERE id = r.entity_id;
    ELSIF r.price_field = 'price' THEN
      UPDATE public.product_variants SET price = r.old_price WHERE id = r.entity_id;
    ELSE
      UPDATE public.product_variants SET sale_price = r.old_price WHERE id = r.entity_id;
    END IF;
    UPDATE public.price_adjustment_items SET restored_at = now() WHERE id = r.id;
  END LOOP;
  UPDATE public.price_adjustments SET status = 'reverted', reverted_at = now() WHERE id = p_adjustment_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.apply_store_price_adjustment(UUID,TEXT,TEXT,TEXT,NUMERIC) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revert_store_price_adjustment(UUID) TO authenticated;
