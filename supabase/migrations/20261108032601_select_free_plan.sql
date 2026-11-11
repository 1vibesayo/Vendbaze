
-- ============================================================
-- VENDBAZE: SECURE FREE PLAN SELECTION
-- ============================================================

CREATE OR REPLACE FUNCTION public.select_free_plan()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid;
    v_onboarding_completed_at timestamptz;
    v_subscription public.merchant_subscriptions%ROWTYPE;
    v_previous_plan public.subscription_plans%ROWTYPE;
    v_free_plan public.subscription_plans%ROWTYPE;
BEGIN
    -- Identify the authenticated merchant.
    v_user_id := (SELECT auth.uid());

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.';
    END IF;

    -- Lock the profile and verify onboarding is incomplete.
    SELECT onboarding_completed_at
    INTO v_onboarding_completed_at
    FROM public.profiles
    WHERE id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Merchant profile not found.';
    END IF;

    IF v_onboarding_completed_at IS NOT NULL THEN
        RAISE EXCEPTION 'Onboarding has already been completed.';
    END IF;

    -- Retrieve the existing subscription.
    SELECT *
    INTO v_subscription
    FROM public.merchant_subscriptions
    WHERE merchant_id = v_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Merchant subscription not found.';
    END IF;

    -- Retrieve the existing plan for subscription history.
    SELECT *
    INTO v_previous_plan
    FROM public.subscription_plans
    WHERE id = v_subscription.plan_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Current subscription plan not found.';
    END IF;

    -- Retrieve the active Free plan.
    SELECT *
    INTO v_free_plan
    FROM public.subscription_plans
    WHERE slug = 'free'
      AND is_active = true;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'The Free plan is currently unavailable.';
    END IF;

    -- Update the existing subscription.
    UPDATE public.merchant_subscriptions
    SET
        plan_id = v_free_plan.id,
        subscription_price_id = NULL,
        billing_interval = NULL,
        status = 'active',
        current_period_start = NULL,
        current_period_end = NULL,
        activated_at = now(),
        cancelled_at = NULL,
        suspended_at = NULL,
        cancel_at_period_end = false,
        payment_grace_period_ends_at = NULL
    WHERE id = v_subscription.id;

    -- Record the plan selection.
    INSERT INTO public.subscription_history (
        merchant_subscription_id,
        previous_plan_id,
        new_plan_id,
        event_type,
        previous_plan_snapshot,
        new_plan_snapshot,
        amount_paid,
        currency,
        actor_id,
        notes
    )
    VALUES (
        v_subscription.id,
        v_previous_plan.id,
        v_free_plan.id,
        'plan_selected',
        jsonb_build_object(
            'name', v_previous_plan.name,
            'slug', v_previous_plan.slug,
            'monthly_price', v_previous_plan.monthly_price,
            'currency', v_previous_plan.currency
        ),
        jsonb_build_object(
            'name', v_free_plan.name,
            'slug', v_free_plan.slug,
            'monthly_price', v_free_plan.monthly_price,
            'currency', v_free_plan.currency,
            'max_stores', v_free_plan.max_stores,
            'max_products_per_store', v_free_plan.max_products_per_store,
            'max_theme_choices', v_free_plan.max_theme_choices,
            'whatsapp_checkout', v_free_plan.whatsapp_checkout,
            'custom_domains', v_free_plan.custom_domains,
            'facebook_pixel', v_free_plan.facebook_pixel,
            'analytics_level', v_free_plan.analytics_level,
            'product_video_uploads', v_free_plan.product_video_uploads,
            'vendtag', v_free_plan.vendtag,
            'email_marketing', v_free_plan.email_marketing
        ),
        0,
        v_free_plan.currency,
        v_user_id,
        'Merchant selected the Free plan during onboarding.'
    );

    -- Complete onboarding only after the selection succeeds.
    UPDATE public.profiles
    SET onboarding_completed_at = now()
    WHERE id = v_user_id;

    RETURN v_subscription.id;
END;
$$;

-- Only authenticated users can execute this function.
REVOKE ALL ON FUNCTION public.select_free_plan()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.select_free_plan()
TO authenticated;
