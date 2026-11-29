
-- ============================================================
-- VENDBAZE: STOREFRONT BUILDER FOUNDATION
-- Stage 1: Theme assignment and draft/published design storage
-- ============================================================

-- 1. Ensure the existing default theme is registered.
-- Do not overwrite an existing theme's configuration.

INSERT INTO public.themes (
    name,
    slug,
    description,
    configuration,
    is_active,
    sort_order
)
VALUES (
    'Default',
    'default',
    'Vendbaze default storefront theme.',
    '{"schema_version": 1}'::jsonb,
    true,
    0
)
ON CONFLICT (slug) DO NOTHING;


-- 2. Store-specific storefront design records.
-- Every store gets one design record.
-- Draft and published values are intentionally separate.

CREATE TABLE public.storefront_designs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    store_id uuid NOT NULL UNIQUE
        REFERENCES public.stores(id) ON DELETE CASCADE,

    draft_theme_id uuid NOT NULL
        REFERENCES public.themes(id) ON DELETE RESTRICT,

    published_theme_id uuid
        REFERENCES public.themes(id) ON DELETE RESTRICT,

    draft_config jsonb NOT NULL DEFAULT
        '{
            "schema_version": 1,
            "design": {},
            "homepage": {
                "sections": []
            },
            "navigation": {
                "header": [],
                "footer": []
            },
            "pages": []
        }'::jsonb,

    published_config jsonb,

    draft_version integer NOT NULL DEFAULT 1,
    published_version integer,

    published_at timestamptz,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT storefront_designs_draft_config_object
        CHECK (jsonb_typeof(draft_config) = 'object'),

    CONSTRAINT storefront_designs_published_config_object
        CHECK (
            published_config IS NULL
            OR jsonb_typeof(published_config) = 'object'
        ),

    CONSTRAINT storefront_designs_draft_version_check
        CHECK (draft_version > 0),

    CONSTRAINT storefront_designs_published_version_check
        CHECK (
            published_version IS NULL
            OR published_version > 0
        ),

    CONSTRAINT storefront_designs_publication_state_check
        CHECK (
            (
                published_theme_id IS NULL
                AND published_config IS NULL
                AND published_version IS NULL
                AND published_at IS NULL
            )
            OR
            (
                published_theme_id IS NOT NULL
                AND published_config IS NOT NULL
                AND published_version IS NOT NULL
                AND published_at IS NOT NULL
            )
        )
);


-- 3. Indexes for store and theme lookups.

CREATE INDEX storefront_designs_draft_theme_idx
    ON public.storefront_designs (draft_theme_id);

CREATE INDEX storefront_designs_published_theme_idx
    ON public.storefront_designs (published_theme_id)
    WHERE published_theme_id IS NOT NULL;


-- 4. Automatically update updated_at.

CREATE TRIGGER set_storefront_designs_updated_at
BEFORE UPDATE ON public.storefront_designs
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 5. Restrict access to the owning merchant.

ALTER TABLE public.storefront_designs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.storefront_designs FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE
ON public.storefront_designs
TO authenticated;


CREATE POLICY "Merchants can view their storefront designs"
ON public.storefront_designs
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.stores
        WHERE stores.id = storefront_designs.store_id
          AND stores.merchant_id = (SELECT auth.uid())
    )
);


CREATE POLICY "Merchants can create their storefront designs"
ON public.storefront_designs
FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.stores
        WHERE stores.id = storefront_designs.store_id
          AND stores.merchant_id = (SELECT auth.uid())
    )
);


CREATE POLICY "Merchants can update their storefront designs"
ON public.storefront_designs
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.stores
        WHERE stores.id = storefront_designs.store_id
          AND stores.merchant_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.stores
        WHERE stores.id = storefront_designs.store_id
          AND stores.merchant_id = (SELECT auth.uid())
    )
);


-- 6. Initialize a design record automatically whenever
-- a new store is created.

CREATE OR REPLACE FUNCTION public.initialize_storefront_design()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    default_theme_id uuid;
BEGIN
    SELECT id
    INTO default_theme_id
    FROM public.themes
    WHERE slug = 'default'
    LIMIT 1;

    IF default_theme_id IS NULL THEN
        RAISE EXCEPTION
            'The default Vendbaze storefront theme is missing.';
    END IF;

    INSERT INTO public.storefront_designs (
        store_id,
        draft_theme_id
    )
    VALUES (
        NEW.id,
        default_theme_id
    )
    ON CONFLICT (store_id) DO NOTHING;

    RETURN NEW;
END;
$$;


REVOKE ALL
ON FUNCTION public.initialize_storefront_design()
FROM PUBLIC, anon, authenticated;


CREATE TRIGGER initialize_storefront_design_after_store_insert
AFTER INSERT ON public.stores
FOR EACH ROW
EXECUTE FUNCTION public.initialize_storefront_design();


-- 7. Create design records for all existing stores.
-- Existing published storefronts are not changed.

INSERT INTO public.storefront_designs (
    store_id,
    draft_theme_id
)
SELECT
    stores.id,
    themes.id
FROM public.stores
CROSS JOIN public.themes
WHERE themes.slug = 'default'
ON CONFLICT (store_id) DO NOTHING;


-- ============================================================
-- END OF STOREFRONT BUILDER FOUNDATION
-- ============================================================
