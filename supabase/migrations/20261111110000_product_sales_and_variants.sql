
DROP POLICY IF EXISTS "Merchants can create their product variants"
  ON public.product_variants;

CREATE POLICY "Merchants can create their product variants"
  ON public.product_variants
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.id = product_variants.product_id
        AND p.store_id = product_variants.store_id
        AND p.merchant_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Merchants can update their product variants"
  ON public.product_variants;

CREATE POLICY "Merchants can update their product variants"
  ON public.product_variants
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.id = product_variants.product_id
        AND p.store_id = product_variants.store_id
        AND p.merchant_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.id = product_variants.product_id
        AND p.store_id = product_variants.store_id
        AND p.merchant_id = auth.uid()
    )
  );
