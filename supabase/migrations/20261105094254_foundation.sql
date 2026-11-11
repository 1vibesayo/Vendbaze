
-- ============================================================
-- VENDBAZE: FOUNDATION MIGRATION
-- Stage 3.1.1
-- ============================================================


-- ============================================================
-- 1. PROFILES
-- One profile per authenticated user.
-- ============================================================

create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text,
    full_name text,
    avatar_url text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
on public.profiles
for select
to authenticated
using (id = (select auth.uid()));

create policy "Users can update their own profile"
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

revoke all on public.profiles from anon, authenticated;

grant select on public.profiles to authenticated;

grant update (full_name, avatar_url)
on public.profiles to authenticated;


-- ============================================================
-- 2. AUTOMATIC TIMESTAMP MANAGEMENT
-- PostgreSQL maintains updated_at automatically.
-- ============================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

revoke all on function public.set_updated_at()
from public, anon, authenticated;

create trigger set_profiles_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();


-- ============================================================
-- 3. THEMES
-- Global catalogue of available storefront themes.
-- Plan limits determine how many themes a merchant can use.
-- ============================================================

create table public.themes (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    slug text not null unique,
    description text,
    preview_image_url text,
    configuration jsonb not null default '{}'::jsonb,
    is_active boolean not null default true,
    sort_order integer not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint themes_name_check
        check (length(trim(name)) > 0),

    constraint themes_slug_check
        check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),

    constraint themes_configuration_object
        check (jsonb_typeof(configuration) = 'object')
);

alter table public.themes enable row level security;

create policy "Public can view active themes"
on public.themes
for select
to anon, authenticated
using (is_active = true);

revoke all on public.themes from anon, authenticated;

grant select on public.themes to anon, authenticated;

create trigger set_themes_updated_at
before update on public.themes
for each row
execute function public.set_updated_at();


-- ============================================================
-- 4. SUBSCRIPTION PLANS
-- Central source of truth for pricing and entitlements.
-- NULL limits mean unlimited.
-- ============================================================

create table public.subscription_plans (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    slug text not null unique,
    description text,

    monthly_price numeric(12, 2) not null default 0,
    currency text not null default 'NGN',

    max_stores integer not null,
    max_products_per_store integer,
    max_theme_choices integer,

    whatsapp_checkout boolean not null default true,
    custom_domains boolean not null default false,
    facebook_pixel boolean not null default false,

    analytics_level text not null default 'none',
    product_video_uploads boolean not null default false,
    vendtag boolean not null default false,
    email_marketing boolean not null default false,

    is_active boolean not null default true,
    sort_order integer not null default 0,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint subscription_plans_name_check
        check (length(trim(name)) > 0),

    constraint subscription_plans_slug_check
        check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),

    constraint subscription_plans_price_check
        check (monthly_price >= 0),

    constraint subscription_plans_currency_check
        check (currency ~ '^[A-Z]{3}$'),

    constraint subscription_plans_store_limit_check
        check (max_stores > 0),

    constraint subscription_plans_product_limit_check
        check (
            max_products_per_store is null
            or max_products_per_store > 0
        ),

    constraint subscription_plans_theme_limit_check
        check (
            max_theme_choices is null
            or max_theme_choices > 0
        ),

    constraint subscription_plans_analytics_check
        check (analytics_level in ('none', 'basic', 'advanced'))
);

alter table public.subscription_plans enable row level security;

create policy "Public can view active subscription plans"
on public.subscription_plans
for select
to anon, authenticated
using (is_active = true);

revoke all on public.subscription_plans from anon, authenticated;

grant select on public.subscription_plans to anon, authenticated;

create trigger set_subscription_plans_updated_at
before update on public.subscription_plans
for each row
execute function public.set_updated_at();


-- ============================================================
-- 5. MERCHANT SUBSCRIPTIONS
-- One subscription controls all stores belonging to a merchant.
-- ============================================================

create table public.merchant_subscriptions (
    id uuid primary key default gen_random_uuid(),

    merchant_id uuid not null unique
        references public.profiles(id) on delete restrict,

    plan_id uuid not null
        references public.subscription_plans(id) on delete restrict,

    status text not null default 'active',

    current_period_start timestamptz,
    current_period_end timestamptz,

    activated_at timestamptz not null default now(),
    cancelled_at timestamptz,
    suspended_at timestamptz,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint merchant_subscriptions_status_check
        check (
            status in (
                'active',
                'expired',
                'cancelled',
                'suspended'
            )
        ),

    constraint merchant_subscriptions_period_check
        check (
            (
                current_period_start is null
                and current_period_end is null
            )
            or
            (
                current_period_start is not null
                and current_period_end is not null
                and current_period_end > current_period_start
            )
        )
);

create index idx_merchant_subscriptions_plan
on public.merchant_subscriptions (plan_id);

alter table public.merchant_subscriptions enable row level security;

create policy "Merchants can view their own subscription"
on public.merchant_subscriptions
for select
to authenticated
using (merchant_id = (select auth.uid()));

revoke all on public.merchant_subscriptions from anon, authenticated;

grant select on public.merchant_subscriptions to authenticated;

create trigger set_merchant_subscriptions_updated_at
before update on public.merchant_subscriptions
for each row
execute function public.set_updated_at();


-- ============================================================
-- 6. SUBSCRIPTION HISTORY
-- Immutable record of subscription changes.
-- Snapshots preserve historical plan details and pricing.
-- ============================================================

create table public.subscription_history (
    id uuid primary key default gen_random_uuid(),

    merchant_subscription_id uuid not null
        references public.merchant_subscriptions(id) on delete restrict,

    previous_plan_id uuid
        references public.subscription_plans(id) on delete set null,

    new_plan_id uuid
        references public.subscription_plans(id) on delete restrict,

    event_type text not null,

    previous_plan_snapshot jsonb,
    new_plan_snapshot jsonb not null,

    amount_paid numeric(12, 2),
    currency text not null default 'NGN',

    actor_id uuid
        references public.profiles(id) on delete set null,

    notes text,
    metadata jsonb not null default '{}'::jsonb,

    created_at timestamptz not null default now(),

    constraint subscription_history_event_check
        check (
            event_type in (
                'provisioned',
                'activated',
                'renewed',
                'upgraded',
                'downgraded',
                'expired',
                'cancelled',
                'suspended',
                'reactivated'
            )
        ),

    constraint subscription_history_amount_check
        check (amount_paid is null or amount_paid >= 0),

    constraint subscription_history_currency_check
        check (currency ~ '^[A-Z]{3}$'),

    constraint subscription_history_metadata_check
        check (jsonb_typeof(metadata) = 'object'),

    constraint subscription_history_snapshot_check
        check (jsonb_typeof(new_plan_snapshot) = 'object')
);

create index idx_subscription_history_subscription
on public.subscription_history (
    merchant_subscription_id,
    created_at desc
);

create index idx_subscription_history_new_plan
on public.subscription_history (new_plan_id);

alter table public.subscription_history enable row level security;

create policy "Merchants can view their subscription history"
on public.subscription_history
for select
to authenticated
using (
    exists (
        select 1
        from public.merchant_subscriptions ms
        where ms.id = subscription_history.merchant_subscription_id
          and ms.merchant_id = (select auth.uid())
    )
);

revoke all on public.subscription_history from anon, authenticated;

grant select on public.subscription_history to authenticated;


-- ============================================================
-- 7. SEED SUBSCRIPTION PLANS
-- Agreed Vendbaze pricing and entitlements.
-- ============================================================

insert into public.subscription_plans (
    name,
    slug,
    description,
    monthly_price,
    currency,
    max_stores,
    max_products_per_store,
    max_theme_choices,
    whatsapp_checkout,
    custom_domains,
    facebook_pixel,
    analytics_level,
    product_video_uploads,
    vendtag,
    email_marketing,
    sort_order
)
values

(
    'Free',
    'free',
    'Start selling online at no monthly cost.',
    0,
    'NGN',
    1,
    10,
    1,
    true,
    false,
    false,
    'none',
    false,
    false,
    false,
    1
),

(
    'Starter',
    'starter',
    'More products, customization and business insights.',
    8500,
    'NGN',
    1,
    100,
    3,
    true,
    true,
    true,
    'basic',
    false,
    false,
    false,
    2
),

(
    'Growth',
    'growth',
    'The complete toolkit for growing online businesses.',
    20000,
    'NGN',
    3,
    null,
    null,
    true,
    true,
    true,
    'advanced',
    true,
    true,
    true,
    3
);


-- ============================================================
-- 8. AUTOMATIC PROFILE CREATION
-- A profile is created whenever a user registers.
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public.profiles (
        id,
        email,
        full_name
    )
    values (
        new.id,
        new.email,
        coalesce(
            new.raw_user_meta_data ->> 'full_name',
            new.raw_user_meta_data ->> 'name'
        )
    )
    on conflict (id)
    do update set
        email = excluded.email;

    return new;
end;
$$;

revoke all on function public.handle_new_user()
from public, anon, authenticated;

create trigger on_auth_user_created
after insert or update of email
on auth.users
for each row
execute function public.handle_new_user();


-- ============================================================
-- 9. AUTOMATIC FREE SUBSCRIPTION PROVISIONING
-- Every newly created profile receives a permanent Free plan.
-- ============================================================

create or replace function public.provision_free_subscription()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_plan public.subscription_plans%rowtype;
    v_subscription_id uuid;
begin
    select *
    into v_plan
    from public.subscription_plans
    where slug = 'free'
      and is_active = true;

    if not found then
        raise exception 'The active Free subscription plan was not found.';
    end if;

    insert into public.merchant_subscriptions (
        merchant_id,
        plan_id,
        status
    )
    values (
        new.id,
        v_plan.id,
        'active'
    )
    returning id into v_subscription_id;

    insert into public.subscription_history (
        merchant_subscription_id,
        new_plan_id,
        event_type,
        new_plan_snapshot,
        amount_paid,
        currency
    )
    values (
        v_subscription_id,
        v_plan.id,
        'provisioned',
        jsonb_build_object(
            'name', v_plan.name,
            'slug', v_plan.slug,
            'monthly_price', v_plan.monthly_price,
            'currency', v_plan.currency,
            'max_stores', v_plan.max_stores,
            'max_products_per_store', v_plan.max_products_per_store,
            'max_theme_choices', v_plan.max_theme_choices,
            'whatsapp_checkout', v_plan.whatsapp_checkout,
            'custom_domains', v_plan.custom_domains,
            'facebook_pixel', v_plan.facebook_pixel,
            'analytics_level', v_plan.analytics_level,
            'product_video_uploads', v_plan.product_video_uploads,
            'vendtag', v_plan.vendtag,
            'email_marketing', v_plan.email_marketing
        ),
        0,
        v_plan.currency
    );

    return new;
end;
$$;

revoke all on function public.provision_free_subscription()
from public, anon, authenticated;

create trigger on_profile_created_provision_free_plan
after insert
on public.profiles
for each row
execute function public.provision_free_subscription();


-- ============================================================
-- END OF VENDBAZE FOUNDATION MIGRATION
-- ============================================================
