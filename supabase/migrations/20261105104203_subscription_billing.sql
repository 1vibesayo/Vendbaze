
-- ============================================================
-- VENDBAZE: SUBSCRIPTION BILLING
-- Migration: 20261105104203_subscription_billing.sql
-- ============================================================


-- 1. ONBOARDING GATE
-- A merchant cannot access the dashboard until onboarding
-- is completed after selecting a subscription plan.

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz;


-- 2. SUBSCRIPTION PRICES
-- Free has no billing prices.
-- Starter and Growth each have four billing options.
-- Paystack plan codes are populated after Paystack setup.

CREATE TABLE IF NOT EXISTS public.subscription_prices (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    plan_id uuid NOT NULL
        REFERENCES public.subscription_plans(id)
        ON DELETE RESTRICT,

    billing_interval text NOT NULL
        CHECK (
            billing_interval IN (
                'monthly',
                'quarterly',
                'biannually',
                'annually'
            )
        ),

    interval_months smallint NOT NULL
        CHECK (interval_months IN (1, 3, 6, 12)),

    amount numeric(12, 2) NOT NULL
        CHECK (amount >= 0),

    discount_percent numeric(5, 2) NOT NULL DEFAULT 0
        CHECK (discount_percent >= 0 AND discount_percent <= 100),

    currency text NOT NULL DEFAULT 'NGN'
        CHECK (currency ~ '^[A-Z]{3}$'),

    paystack_plan_code text UNIQUE,

    is_active boolean NOT NULL DEFAULT true,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT subscription_prices_plan_interval_unique
        UNIQUE (plan_id, billing_interval),

    CONSTRAINT subscription_prices_interval_consistency
        CHECK (
            (billing_interval = 'monthly' AND interval_months = 1)
            OR (billing_interval = 'quarterly' AND interval_months = 3)
            OR (billing_interval = 'biannually' AND interval_months = 6)
            OR (billing_interval = 'annually' AND interval_months = 12)
        )
);

CREATE INDEX IF NOT EXISTS idx_subscription_prices_plan
ON public.subscription_prices(plan_id);

ALTER TABLE public.subscription_prices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active subscription prices are publicly readable"
ON public.subscription_prices
FOR SELECT
TO anon, authenticated
USING (is_active = true);

GRANT SELECT ON public.subscription_prices TO anon, authenticated;

CREATE TRIGGER set_subscription_prices_updated_at
BEFORE UPDATE ON public.subscription_prices
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 3. SEED SUBSCRIPTION PRICES
-- Amounts are exact and reflect the agreed discounts.

INSERT INTO public.subscription_prices (
    plan_id,
    billing_interval,
    interval_months,
    amount,
    discount_percent,
    currency
)
SELECT
    plans.id,
    prices.billing_interval,
    prices.interval_months,
    prices.amount,
    prices.discount_percent,
    'NGN'
FROM (
    VALUES
        ('starter', 'monthly', 1, 8500.00, 0.00),
        ('starter', 'quarterly', 3, 23460.00, 8.00),
        ('starter', 'biannually', 6, 44880.00, 12.00),
        ('starter', 'annually', 12, 81600.00, 20.00),

        ('growth', 'monthly', 1, 20000.00, 0.00),
        ('growth', 'quarterly', 3, 55200.00, 8.00),
        ('growth', 'biannually', 6, 105600.00, 12.00),
        ('growth', 'annually', 12, 192000.00, 20.00)
) AS prices(
    plan_slug,
    billing_interval,
    interval_months,
    amount,
    discount_percent
)
JOIN public.subscription_plans AS plans
    ON plans.slug = prices.plan_slug
ON CONFLICT (plan_id, billing_interval) DO UPDATE SET
    interval_months = EXCLUDED.interval_months,
    amount = EXCLUDED.amount,
    discount_percent = EXCLUDED.discount_percent,
    currency = EXCLUDED.currency;


-- 4. ENSURE STARTER VIDEO UPLOADS MATCH THE FINAL PLAN

UPDATE public.subscription_plans
SET product_video_uploads = true
WHERE slug = 'starter';


-- 5. EXTEND MERCHANT SUBSCRIPTIONS
-- Keep the existing single-subscription-per-merchant model.
--
-- Failed renewal policy:
-- Merchants retain access for 3 days after a failed renewal.
-- If payment succeeds during this period, the deadline is cleared.
-- If the deadline passes without successful payment, the
-- subscription and associated store access will be suspended
-- by server-side billing logic.

ALTER TABLE public.merchant_subscriptions
ADD COLUMN IF NOT EXISTS subscription_price_id uuid
    REFERENCES public.subscription_prices(id)
    ON DELETE RESTRICT,

ADD COLUMN IF NOT EXISTS billing_interval text
    CHECK (
        billing_interval IS NULL
        OR billing_interval IN (
            'monthly',
            'quarterly',
            'biannually',
            'annually'
        )
    ),

ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean
    NOT NULL DEFAULT false,

ADD COLUMN IF NOT EXISTS payment_grace_period_ends_at timestamptz;


-- 6. PRIVATE PAYSTACK BILLING CREDENTIALS
-- Sensitive billing details must never be exposed to browser clients.
-- The email token must be encrypted by the application before storage.

CREATE TABLE IF NOT EXISTS public.subscription_billing_credentials (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    merchant_subscription_id uuid NOT NULL UNIQUE
        REFERENCES public.merchant_subscriptions(id)
        ON DELETE RESTRICT,

    paystack_customer_code text,
    paystack_subscription_code text,
    paystack_email_token_encrypted text,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.subscription_billing_credentials
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.subscription_billing_credentials
FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.subscription_billing_credentials
TO service_role;

CREATE TRIGGER set_subscription_billing_credentials_updated_at
BEFORE UPDATE ON public.subscription_billing_credentials
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 7. SUBSCRIPTION PAYMENT TRANSACTIONS
-- Records initial subscription payments and recurring charges.

CREATE TABLE IF NOT EXISTS public.subscription_payments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    merchant_id uuid NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE RESTRICT,

    merchant_subscription_id uuid NOT NULL
        REFERENCES public.merchant_subscriptions(id)
        ON DELETE RESTRICT,

    subscription_price_id uuid NOT NULL
        REFERENCES public.subscription_prices(id)
        ON DELETE RESTRICT,

    provider text NOT NULL DEFAULT 'paystack'
        CHECK (provider = 'paystack'),

    payment_type text NOT NULL
        CHECK (
            payment_type IN (
                'initial_subscription',
                'renewal',
                'plan_change'
            )
        ),

    provider_reference text NOT NULL UNIQUE,

    provider_transaction_id text UNIQUE,

    amount numeric(12, 2) NOT NULL
        CHECK (amount >= 0),

    currency text NOT NULL DEFAULT 'NGN'
        CHECK (currency ~ '^[A-Z]{3}$'),

    status text NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'successful',
                'failed',
                'abandoned',
                'refunded'
            )
        ),

    paid_at timestamptz,
    failure_reason text,

    metadata jsonb NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(metadata) = 'object'),

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscription_payments_merchant
ON public.subscription_payments(merchant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_subscription_payments_subscription
ON public.subscription_payments(merchant_subscription_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_subscription_payments_status
ON public.subscription_payments(status);

ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Merchants can view their own subscription payments"
ON public.subscription_payments
FOR SELECT
TO authenticated
USING (merchant_id = (SELECT auth.uid()));

GRANT SELECT ON public.subscription_payments TO authenticated;

REVOKE INSERT, UPDATE, DELETE
ON public.subscription_payments
FROM anon, authenticated;

GRANT ALL ON public.subscription_payments TO service_role;

CREATE TRIGGER set_subscription_payments_updated_at
BEFORE UPDATE ON public.subscription_payments
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 8. PAYSTACK WEBHOOK EVENTS
-- Private event records support safe, idempotent webhook processing.

CREATE TABLE IF NOT EXISTS public.subscription_webhook_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    provider text NOT NULL DEFAULT 'paystack'
        CHECK (provider = 'paystack'),

    event_key text NOT NULL,

    event_type text NOT NULL,

    processing_status text NOT NULL DEFAULT 'received'
        CHECK (
            processing_status IN (
                'received',
                'processing',
                'processed',
                'failed'
            )
        ),

    payload jsonb NOT NULL
        CHECK (jsonb_typeof(payload) = 'object'),

    error_message text,

    received_at timestamptz NOT NULL DEFAULT now(),
    processed_at timestamptz,

    CONSTRAINT subscription_webhook_events_unique
        UNIQUE (provider, event_key)
);

CREATE INDEX IF NOT EXISTS idx_subscription_webhook_events_status
ON public.subscription_webhook_events(processing_status, received_at);

ALTER TABLE public.subscription_webhook_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.subscription_webhook_events
FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.subscription_webhook_events
TO service_role;


-- 9. EXTEND SUBSCRIPTION HISTORY EVENTS

ALTER TABLE public.subscription_history
DROP CONSTRAINT IF EXISTS subscription_history_event_type_check;

ALTER TABLE public.subscription_history
ADD CONSTRAINT subscription_history_event_type_check
CHECK (
    event_type IN (
        'provisioned',
        'activated',
        'renewed',
        'upgraded',
        'downgraded',
        'expired',
        'cancelled',
        'suspended',
        'reactivated',
        'plan_selected',
        'payment_verified',
        'payment_failed',
        'renewal_failed',
        'payment_refunded'
    )
);
