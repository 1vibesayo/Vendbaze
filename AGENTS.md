# Vendbaze
# AI Agent Guidelines & Architecture Blueprint

This document is the authoritative source of truth for all AI agents, engineers, and contributors working on the Vendbaze platform.

All implementation decisions, database schemas, application logic, security policies, and user experiences must comply with the requirements outlined here.

When a requirement is unclear, do not silently invent a solution. Explain the ambiguity, identify the affected areas, and request clarification when the decision materially affects product behaviour, data integrity, security, or cost.

---

## 1. Project Overview & Vision

Vendbaze is a high-performance, multi-tenant e-commerce SaaS platform that enables merchants in emerging markets, starting with Nigeria and West Africa, to create, manage, and grow independent online storefronts.

### Core Value Propositions

- **Instant Merchant Onboarding:** Three-day free trial and straightforward store creation.
- **Frictionless Buyer Experience:** Guest browsing and cart management with no mandatory customer account creation.
- **WhatsApp-First Conversational Checkout (V1):** Customers initiate purchases through prefilled WhatsApp messages sent directly to merchants.
- **Physical-to-Digital Commerce:** VendTag NFC technology allows merchants to connect physical products, marketing materials, and locations to digital destinations.
- **Incentivized Growth:** Native affiliate programme with configurable referral commissions and an auditable commission ledger.
- **Extensible Architecture:** Clean separation of catalog, cart, orders, subscriptions, and checkout logic to allow future payment integrations without unnecessary architectural changes.

### Core Product Principles

1. Keep the platform simple, fast, and affordable to operate.
2. Prioritize Nigerian merchants and their operational needs.
3. Design for mobile-first experiences.
4. Protect merchant data through database-enforced tenant isolation.
5. Avoid unnecessary infrastructure, dependencies, and abstractions.
6. Preserve merchant data when subscriptions expire.
7. Never confuse a checkout enquiry with a confirmed order or payment.
8. Build only what belongs in the confirmed product scope.

---

## 2. Technology Stack

### Core Stack

- **Framework:** Next.js App Router.
- **Language:** TypeScript with strict mode.
- **Styling:** Tailwind CSS v4.
- **Database:** Supabase PostgreSQL.
- **Authentication:** Supabase Auth.
- **File Storage:** Supabase Storage.
- **Hosting and Edge Infrastructure:** Cloudflare Workers using OpenNext for Cloudflare.
- **Email Dispatch:** Resend for application emails, including staff invitations and merchant notifications.
- **Customer Checkout (V1):** WhatsApp deep links using the official `https://wa.me/` protocol.

### V1 Payment Restriction

Vendbaze V1 does NOT include:

- Paystack or any other online payment gateway.
- Credit or debit card processing.
- Payment gateway webhooks.
- Merchant Paystack subaccounts.
- Split payments.
- Automatic payment confirmation.
- Online payment checkout.
- Platform-managed buyer-to-merchant financial settlement.

Customers and merchants handle payment independently outside Vendbaze.

Examples include direct bank transfers, cash on delivery, and other arrangements agreed between the customer and merchant.

This restriction applies to the entire V1 implementation, including database schemas, UI, API routes, Server Actions, and background processes.

Do not introduce payment gateway dependencies or payment processing infrastructure into V1.

### Dependency Rules

- Use the dependencies already installed in the project wherever practical.
- Do not downgrade, replace, or install dependencies without a concrete technical reason.
- Explain the purpose and impact of proposed dependency changes before making them.
- Avoid unnecessary packages where native platform functionality is sufficient.

---

## 3. Product & Multi-Tenant Architecture

### 3.1 Domain and Routing Topology

Vendbaze uses a multi-tenant domain architecture.

| Domain | Purpose | Application Area |
|---|---|---|
| `vendbaze.com` | Marketing and merchant onboarding | Marketing |
| `www.vendbaze.com` | Marketing website | Marketing |
| `admin.vendbaze.com` | Superadmin management | Admin |
| `affiliate.vendbaze.com` | Affiliate portal | Affiliate |
| `app.vendbaze.com` | Merchant administration | Dashboard |
| `[merchant].vendbaze.com` | Public merchant storefront | Storefront |
| `[custom-domain.com]` | Merchant custom domain | Storefront |

The application may use different internal route groups, but domain resolution must be handled consistently through the Next.js and Cloudflare routing architecture.

Do not assume that a subdomain automatically provides authorization. Every protected route must independently validate the authenticated user's permissions.

Custom domain support must not be treated as complete until domain ownership verification and traffic routing are implemented.

### 3.2 Multi-Tenancy Model

Vendbaze uses a shared database and shared schema architecture.

Every tenant-owned record must be associated with the appropriate `store_id`.

Tenant isolation must be enforced at the database level, not merely through frontend filtering or application-level query conditions.

### 3.3 Row Level Security

- RLS must be enabled on every table containing protected application or tenant data.
- Policies must enforce the correct ownership, membership, and permission boundaries.
- Public access must be explicitly restricted to the data required by public storefronts.
- Never assume that hiding a UI element prevents unauthorized database access.
- Do not grant broad table access simply to make an application feature work.

### 3.4 Store Membership and Permissions

Use centralized authorization helpers:

- `is_store_member(store_id)` checks whether the authenticated user is the store owner or an active staff member.
- `has_store_permission(store_id, permission)` checks whether the authenticated user has the required permission.
- Store owners automatically possess all store-level permissions.

These functions must validate the authenticated user's identity and the relevant store membership.

The permission system must not allow staff members to grant themselves additional permissions or escalate their roles.

### 3.5 Public Storefront Data

Public storefronts must never query unrestricted internal merchant records.

Use dedicated public views or narrowly scoped server-side queries, such as:

- `public_storefront_stores`
- `public_storefront_products`

Where PostgreSQL views are used, configure their security behaviour deliberately. Use `security_invoker` where appropriate so that underlying RLS policies are respected. If another trusted access pattern is required, explicitly document and secure it.

Public storefront responses must exclude:

- Store owner IDs.
- Internal subscription and billing information.
- Cost prices.
- SKU values unless explicitly intended for public display.
- Exact inventory quantities.
- Private store settings.
- Staff information.
- Customer information.
- Internal financial records.
- Administrative metadata.

Expose only fields necessary for the public shopping experience.

### 3.6 SECURITY DEFINER Functions

Any PostgreSQL function using `SECURITY DEFINER` must follow strict security practices:

1. Use a trusted function owner with only the privileges required.
2. Use a fixed, safe search path. Prefer `SET search_path = ''` and fully qualify referenced objects.
3. Explicitly schema-qualify tables, functions, and other database objects.
4. Revoke default execution privileges from `PUBLIC`.
5. Grant execution only to the intended database roles.
6. Validate the caller's identity and authorization inside the function.
7. Validate all arguments and reject unauthorized tenant references.
8. Avoid unsafe dynamic SQL.
9. Document the function's intended caller and security boundary.

Example permission pattern:

```sql
REVOKE EXECUTE ON FUNCTION public.example_function(uuid)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.example_function(uuid)
TO authenticated;
```

The actual grant must match the function's intended access requirements.

Never rely on `current_user` inside a `SECURITY DEFINER` function to identify the original authenticated caller. Use the appropriate authenticated identity, such as `auth.uid()`, and explicitly validate the caller's permissions.

### 3.7 Server-Side Authorization

Every Server Action, API route, and protected server operation must validate:

- Authentication.
- User identity.
- Store context.
- Store membership.
- Required permission.
- Resource ownership.
- Input validity.

Never trust a client-supplied `store_id`, role, user ID, subscription status, price, or financial value without server-side verification.

---

## 4. User Personas & Authorization Model

Vendbaze supports contextual identities rather than mutually exclusive user roles.

A single authenticated user may simultaneously be a store owner, staff member of another store, and affiliate partner.

### 4.1 Global Superadmin

Identity:

`profiles.is_superadmin = true`

Responsibilities:

- Manage platform operations.
- Manage subscription plans.
- Activate and renew merchant subscriptions manually.
- Extend merchant trials.
- Suspend or reactivate stores where authorized.
- Manage affiliate commissions and configuration.
- Review and process affiliate withdrawals.
- Manage platform-level configuration.

Security requirements:

- Superadmin access must be validated through a trusted helper such as `is_superadmin()`.
- Standard users must never be able to modify their own `is_superadmin` value.
- Superadmin bootstrap must use a controlled, trusted database administration procedure.
- Never expose superadmin privileges through client-side form submissions or ordinary profile updates.
- Do not use a trigger that trusts `current_user` as the sole proof of authorization when operating through `SECURITY DEFINER` functions.
- Administrative actions must be authorized server-side and recorded where auditability is required.

### 4.2 Merchant / Store Owner

Identity:

The authenticated user's ID matches `stores.owner_id`.

Permissions:

- Manage products.
- Manage orders.
- Manage storefront settings.
- Manage WhatsApp checkout configuration.
- Manage staff.
- View analytics.
- Manage VendTags.
- View subscription information.
- Access store billing and subscription features.

Owners must not directly modify protected subscription or administrative lifecycle fields.

### 4.3 Merchant Staff

Identity:

An active record exists in `store_staff` for the authenticated user and relevant store.

Staff permissions are contextual and must be enforced per action.

Examples:

- `can_manage_products`
- `can_manage_orders`
- `can_manage_staff`
- `can_view_analytics`
- `can_manage_store_settings`

The actual permission matrix must be centrally defined.

Staff members must never gain permissions beyond those granted by the store owner or authorized management process.

### 4.4 Platform Affiliate / Partner

Identity:

An affiliate record exists in `affiliates` linked to `profiles.id`.

Permissions:

- Access the affiliate portal.
- View referral information.
- View commission records.
- View available balance.
- Submit withdrawal requests.
- Manage permitted payout details.

Affiliates cannot:

- Verify their own accounts.
- Modify their commission records.
- Change their own commission tiers.
- Approve their own withdrawals.
- Mark their own withdrawals as paid.

### 4.5 Customer / Shopper

Customers are unauthenticated guests.

V1 requirements:

- No mandatory registration.
- No customer login.
- No customer passwords.
- No customer account management.
- Cart management without authentication.

Customer information may be recorded by merchants when manually creating orders.

---

## 5. Confirmed Business Requirements (V1 Scope)

### 5.1 Store Lifecycle & Subscription Decoupling

Store lifecycle and subscription lifecycle must be separate.

#### Store Status

`stores.store_status`

Allowed values:

- `active`
- `archived`
- `suspended`

Definitions:

- `active`: Store is operational.
- `archived`: Store has been closed by the merchant or through an authorized retention process. Its data is preserved.
- `suspended`: Store has been administratively blocked by a superadmin.

#### Subscription Status

`stores.subscription_status`

Allowed values:

- `trial`
- `active`
- `past_due`
- `expired`

Definitions:

- `trial`: Store is within its free trial period.
- `active`: Store has a valid paid subscription.
- `past_due`: Subscription requires attention or has entered a defined grace period.
- `expired`: Subscription is no longer valid.

Subscription status and expiry dates must be kept logically consistent.

#### Public Storefront Access Rules

A storefront is publicly accessible only when all of the following conditions are satisfied:

1. `stores.store_status = 'active'`
2. `stores.is_published = true`
3. The subscription is valid.

A valid subscription means either:

```text
subscription_status = 'trial'
AND trial_ends_at > NOW()
```

OR:

```text
subscription_status = 'active'
AND subscription_expires_at > NOW()
```

Expired, past-due, archived, and suspended stores must not be publicly accessible.

The eligibility check must happen server-side.

#### Automatic Expiry

Do not rely on scheduled database polling or cron jobs to determine whether a storefront should remain publicly accessible.

Evaluate subscription expiry against the current time whenever storefront access is requested.

An expired subscription must resolve to an unavailable storefront even if a background process has not updated the stored subscription status.

Background jobs may synchronize status fields or perform administrative maintenance, but they must never be the sole enforcement mechanism for public access.

#### Data Retention

When a trial or paid subscription expires:

- Unpublish or make the storefront unavailable.
- Preserve all merchant data.
- Preserve products.
- Preserve orders.
- Preserve customer records.
- Preserve store settings.
- Preserve staff membership records.
- Preserve subscription history.

The merchant must retain access to the appropriate dashboard features to review their account and renew their subscription.

Do not delete merchant data merely because a subscription expires.

#### Manual Subscription Management (V1)

All subscription activations and renewals are manually managed by superadmins.

Payment occurs outside Vendbaze.

The superadmin confirms payment before activating or renewing a paid subscription.

Superadmins may also grant promotional trial extensions.

All subscription actions must be recorded in an append-only `subscription_history` table.

History should capture:

- Store ID.
- Previous subscription status.
- New subscription status.
- Previous plan.
- New plan.
- Previous expiry.
- New expiry.
- Duration granted.
- Activation source.
- Responsible administrator or system actor.
- Reason.
- Timestamp.

Initial trial records may be generated automatically, with a nullable `modified_by` field where there is no human actor.

#### Trial Extensions

Superadmins may extend a merchant's trial by an approved number of days.

Rules:

- Extensions modify `trial_ends_at`.
- An extension must never convert a trial into an active paid subscription.
- Every extension must be recorded in `subscription_history`.
- The record must include the previous expiry, new expiry, number of days granted, responsible administrator, and reason.

#### Protected Subscription Fields

Merchants and ordinary staff must not be able to directly update:

- `subscription_status`
- `subscription_expires_at`
- `trial_ends_at`
- `plan_id`
- Administrative suspension fields.
- Protected store lifecycle fields.

Store creation, subscription activation, renewal, extension, suspension, and reactivation must use authorized server-side operations or protected database functions.

RLS policies and database permissions must prevent users from bypassing these restrictions through direct Supabase requests.

#### Pricing Plans

Pricing must be configurable through the database.

Initial proposed plans:

| Plan | Monthly Price |
|---|---:|
| Starter | ₦4,500 |
| Growth | ₦9,500 |

These prices are initial business values, not hardcoded application constants.

Plan names, prices, durations, limits, and features should be sourced from the database.

---

### 5.2 Products, Inventory & Catalog Integrity

Inventory is part of the Products module. It is not a separate dashboard navigation section.

#### Product Fields

Products may contain:

- Title.
- Description.
- Price in NGN.
- Compare-at price.
- Cost price.
- SKU.
- Product images.
- `track_quantity`.
- `quantity`.
- Publication status.
- Creation and update timestamps.
- Soft deletion timestamp.

#### SKU Integrity

SKU uniqueness must be enforced per store.

Where applicable, use a partial unique index:

```sql
CREATE UNIQUE INDEX products_store_sku_unique
ON public.products (store_id, LOWER(sku))
WHERE sku IS NOT NULL
  AND sku <> ''
  AND deleted_at IS NULL;
```

#### Soft Deletion

Products should use soft deletion through:

`deleted_at timestamptz NULL`

Historical order records must remain intact when a product is deleted.

Product deletion must not break historical order records or their product snapshots.

#### Out-of-Stock Behaviour

- Out-of-stock products remain visible on public storefronts.
- Display an "Out of Stock" indicator.
- Customers cannot add unavailable products to their cart.
- Quantity availability must be checked again when preparing the checkout message.

#### Storage

Store relative Supabase Storage object paths rather than permanent hardcoded public URLs.

Example:

```text
stores/<store_id>/products/<filename>.webp
```

Use appropriate signed or public URLs according to the bucket's access configuration.

Do not expose private storage objects unintentionally.

#### Inventory Rules

V1 does not automatically deduct inventory when:

- A product is added to a cart.
- A customer changes cart quantities.
- A customer clicks the WhatsApp checkout button.
- WhatsApp opens.
- A customer sends a WhatsApp message.

Merchants manually maintain inventory through their dashboard.

---

### 5.3 WhatsApp Checkout & Order Management (V1)

Vendbaze V1 uses WhatsApp as the primary customer checkout channel.

It is important to distinguish between:

1. A customer preparing a WhatsApp checkout message.
2. A customer sending an enquiry to a merchant.
3. A merchant recording an actual order.

These are separate events.

#### Customer Checkout Flow

1. Customer visits the merchant's public storefront.
2. Customer browses available products.
3. Customer adds products to their cart.
4. Customer adjusts product quantities.
5. Customer reviews their cart.
6. Customer clicks **Checkout on WhatsApp**.
7. Vendbaze generates a WhatsApp deep link using the merchant's configured WhatsApp number.
8. WhatsApp opens with a prefilled message.
9. Customer reviews the message and manually presses Send.

Example:

```text
Hello [Store Name], I would like to place an order:

• 2x Luxury Silk Dress (₦15,000 each) = ₦30,000
• 1x Leather Handbag (₦25,000 each) = ₦25,000

Total Amount: ₦55,000

Please confirm availability and share payment/delivery details. Thank you!
```

#### WhatsApp Deep Link

Use:

```text
https://wa.me/<international_digits>?text=<url_encoded_message>
```

Requirements:

- Merchant configures their WhatsApp number in Store Settings.
- Normalize the number into international digits.
- Do not include a leading `+` in the `wa.me` phone number.
- URL-encode the prefilled message correctly.
- Include product names, quantities, unit prices, item totals, and grand total.
- Include the store name.
- Handle missing or invalid WhatsApp numbers with a clear UI state.
- Do not construct unsafe or malformed links.

#### Cart Rules

- Cart data may persist in localStorage.
- localStorage is only for temporary cart state.
- Cart data is never the source of truth for orders or financial records.
- Validate product availability and pricing before generating the checkout message.
- Do not trust client-submitted prices or totals as authoritative.
- Calculate displayed totals using the current product prices retrieved from trusted application data.
- Handle deleted, unpublished, or unavailable products gracefully.

#### Critical Checkout Restrictions

Clicking Checkout on WhatsApp:

- Does not create an order in the database.
- Does not confirm an order.
- Does not confirm payment.
- Does not deduct inventory.
- Does not guarantee that WhatsApp opened successfully.
- Does not guarantee that the customer sent the message.

Opening WhatsApp is not proof of an enquiry, order, or transaction.

There must be no automatic order creation from a WhatsApp link.

#### Merchant-Recorded Orders

Merchants manually create and manage order records from their dashboard after receiving and agreeing to a customer enquiry.

Order creation must use a secured server-side operation or protected database function, such as:

`create_store_order`

The operation must:

- Authenticate the caller.
- Verify store ownership or `can_manage_orders` permission.
- Validate all product references.
- Confirm every referenced product belongs to the same store.
- Retrieve trusted product prices from the database.
- Validate quantities.
- Calculate totals server-side.
- Capture historical product snapshots.
- Generate a unique store-scoped order number.
- Prevent cross-tenant order creation.

Order items should preserve:

- `product_id`, where applicable.
- `product_title`.
- `unit_price`.
- `quantity`.
- `total_price`.

Historical order snapshots must remain accurate even if the original product is later edited or deleted.

#### Order Number Generation

Use a store-scoped sequence where sequential order numbering is required.

Example:

```text
#VB-1001
#VB-1002
#VB-1003
```

Sequence allocation must be atomic and concurrency-safe, using appropriate database locking or an equivalent safe mechanism.

#### Order Statuses and Payment Status

Order fulfilment status and payment status must be separate concepts.

Possible order statuses include:

- `enquiry`
- `pending`
- `confirmed`
- `fulfilled`
- `cancelled`

Possible payment statuses include:

- `unpaid`
- `paid`
- `partially_paid`
- `refunded`

The final allowed values and transitions must be consistently implemented across the database and application.

In V1:

- Payment status must never be updated automatically.
- No payment gateway or webhook may mark an order as paid.
- A merchant may manually update payment status after independently confirming the payment.
- Every important manual status change should be auditable.
- Do not imply that a WhatsApp message or checkout action proves payment.

#### Referential Integrity

Use database constraints to prevent cross-store relationships.

Where appropriate:

- Enforce composite foreign keys between orders and order items.
- Ensure order items belong to the same store as their parent order.
- Ensure referenced products belong to the same store.
- Use `ON DELETE RESTRICT` where historical references must remain intact.
- Enforce non-negative monetary amounts.
- Enforce strictly positive quantities.

---

### 5.4 Staff Invitation & Permission System

Merchants can invite staff members through email.

Invitations are sent using Resend.

#### Invitation Workflow

1. Store owner or authorized staff member with `can_manage_staff` permission creates an invitation.
2. The server generates a cryptographically secure random 32-byte token.
3. The raw token is sent to the invitee.
4. Only a SHA-256 hash of the token is stored in the database.
5. The invitation expires after seven days.
6. Resend sends an invitation link.
7. The invitee signs up or logs into Vendbaze.
8. The authenticated user accepts the invitation.
9. The system verifies the invitation token and email ownership.
10. The system atomically marks the invitation as accepted and creates the appropriate staff membership.

Example invitation URL:

```text
https://app.vendbaze.com/invite/accept?token=<RAW_TOKEN>
```

#### Acceptance Validation

The protected operation:

`accept_store_invitation(p_raw_token)`

Must:

- Hash the supplied token.
- Find the matching invitation.
- Confirm invitation status is `pending`.
- Confirm the invitation has not expired.
- Verify the authenticated user's email is verified.
- Confirm the verified email matches the invitation email, case-insensitively.
- Prevent duplicate membership creation.
- Atomically accept the invitation and create membership.

Expired, revoked, accepted, or invalid invitations must not be reusable.

#### Staff Security

- Store invitation tokens only as hashes.
- Never expose invitation hashes through the client.
- Prevent unauthorized invitation creation, modification, or revocation.
- Do not allow direct client-side mutations of staff membership records.
- Use protected server operations or database functions for invitation and membership changes.
- Enforce permission checks for store owners and staff.
- Do not allow managers or staff to grant themselves additional privileges.
- Ensure invited roles are within an explicit allowlist.
- Audit important invitation and membership changes.

---

### 5.5 Affiliate Programme & Commission Ledger

Vendbaze includes a native affiliate programme at:

`affiliate.vendbaze.com`

#### Referral Commission Structure

The initial commission schedule is:

| Qualifying Referrals | Commission Per Referral |
|---|---:|
| First 100 | ₦1,000 |
| 101 onwards | ₦2,000 |

These are configurable business rules and must be stored in the database.

Do not hardcode the commission values in application code or database qualification functions.

#### Qualifying Referral

A qualifying referral is a referred merchant's first qualifying paid subscription.

The following do not qualify:

- Free trials.
- Trial extensions.
- Zero-payment promotional activations.
- Duplicate activations.
- Renewals from an already-qualified referral.

A referral must not generate multiple original earning records.

#### Configurable Commission Tiers

Use a database-managed tier configuration, such as:

`affiliate_commission_tiers`

The qualification operation must read the active commission schedule from the database.

The operation must:

- Lock the relevant affiliate record before calculating the next qualifying referral count.
- Determine the applicable tier using the affiliate's lifetime qualifying referral count.
- Apply the correct commission amount.
- Prevent concurrent qualification requests from assigning incorrect tiers.
- Ensure one original earning per qualifying referral.

Superadmins may modify the commission schedule through authorized administrative operations.

Historical commission records must preserve the amount actually awarded, even when future commission tiers change.

#### Commission Ledger

Use an append-only commission ledger, such as:

`affiliate_commissions`

Supported entry types:

- `earning`
- `reversal`

Earnings have positive amounts.

Reversals have negative amounts and must reference the original earning.

A partial unique index should prevent multiple original earning records for the same referral:

```sql
CREATE UNIQUE INDEX idx_commissions_one_earning_per_referral
ON public.affiliate_commissions(referral_id)
WHERE entry_type = 'earning';
```

#### Reversal Integrity

A reversal must:

- Reference an existing original earning.
- Belong to the same affiliate.
- Relate to the same referral.
- Match the permitted reversal amount.
- Be prevented from being applied more than once unless an explicitly designed partial-reversal model exists.
- Preserve the original earning record.

Reversals must not erase historical commission records.

Reversals must not reduce the lifetime qualifying referral count used to determine commission tiers.

Do not allow affiliates to directly insert, update, or delete commission records.

#### Ledger Terminology

The commission ledger is an immutable accounting record of affiliate earnings and reversals.

Do not describe it as a double-entry accounting system unless a complete balanced debit-and-credit accounting model is actually implemented.

#### Affiliate Withdrawal Workflow

Withdrawal balance must be derived from ledger activity and outstanding withdrawal reservations.

Conceptually:

```text
Available Balance =
Total Commission Earnings
- Total Reversals
- Reserved Withdrawal Amounts
```

Reserved amounts include withdrawal requests in the applicable pending, confirmed, approved, or processing states.

The exact withdrawal states must be consistently defined.

#### Withdrawal Process

1. Affiliate submits bank details and a withdrawal request.
2. System validates the request against the affiliate's available balance.
3. Bank account details are verified through the configured verification process.
4. Verified account name is returned.
5. Affiliate confirms the account details.
6. Superadmin reviews the withdrawal.
7. Superadmin approves or rejects the request.
8. Approved withdrawals are processed manually.
9. Superadmin records the payout reference or proof.
10. Withdrawal is marked as paid after successful processing.

The intended processing target is within 24 hours of a workday, subject to the platform's operational policy.

#### Withdrawal Security

- Withdrawal reservations must be atomic.
- Use appropriate row locking to prevent concurrent over-withdrawals.
- Rejected withdrawals must release reserved balances.
- Affiliates must never approve their own withdrawals.
- Affiliates must never mark their own withdrawals as paid.
- Superadmin review and payout actions must be authorized and auditable.
- Do not allow direct client-side mutation of protected withdrawal statuses.
- Record relevant timestamps, including request, confirmation, review, approval, rejection, and payout.
- Handle missing or invalid withdrawal records explicitly.
- Preserve payout references and relevant audit information.

---

### 5.6 VendTag NFC Technology

VendTag NFC management is located under:

**Sales & Growth → My VendTag**

Each NFC tag is associated with one configurable destination.

Supported destinations:

- Merchant storefront homepage.
- Specific product page.
- Direct WhatsApp conversation.
- Custom external URL.

#### Tag Identifiers

VendTag identifiers must be cryptographically random.

Use at least 128 bits of entropy.

Example:

```sql
encode(gen_random_bytes(16), 'hex')
```

Never use sequential IDs, predictable slugs, or low-entropy random identifiers as public tag codes.

#### Redirect Architecture

Example:

```text
https://vendbaze.com/tag/<tag_code>
```

The redirect endpoint resolves the tag and sends the visitor to its configured destination.

#### Redirect Validation

Custom URLs must:

- Use HTTPS.
- Reject unsafe schemes such as `javascript:` and `data:`.
- Reject localhost and private or loopback IP destinations.
- Be validated when created or updated.
- Be revalidated when used where necessary.
- Avoid open redirect and SSRF vulnerabilities.

Where possible, validate using URL parsing and explicit hostname/IP checks rather than relying solely on regular expressions.

#### Scan Analytics

VendTag scans must be recorded without exposing protected merchant data.

The scan system must:

- Enforce subscription and store eligibility.
- Enforce rate limits at a non-bypassable server-side entry point.
- Prevent direct anonymous Supabase RPC calls from bypassing rate limits.
- Avoid trusting client-supplied scan counts.
- Prevent cross-tenant scan associations.
- Preserve scan history as append-only records.
- Use concurrency-safe counters or derive counts from scan records.

Do not grant unrestricted anonymous execution of scan-recording functions if that allows users to bypass the intended rate-limiting mechanism.

If an RPC is used internally, its execution privileges must be restricted to the trusted server-side caller.

#### Referential Integrity

Use composite foreign keys where appropriate:

```text
vendtag_scans(vendtag_id, store_id)
REFERENCES vendtags(id, store_id)
```

This prevents scans from being associated with tags belonging to another store.

---

### 5.7 Custom Domains & Subdomain Security

#### Reserved Subdomains

Maintain a global reserved-slug blacklist.

Initial reserved values include:

```text
admin
affiliate
api
app
www
billing
support
status
mail
vendbaze
checkout
dashboard
auth
login
register
webhook
store
cdn
help
```

The list must be centrally maintained and checked during merchant store creation and slug updates.

#### Slug Integrity

- Slugs must be case-insensitively unique.
- Slugs must follow a defined character and length policy.
- Reserved slugs must be rejected.
- Slug changes must not break existing routing or security boundaries.

Use database constraints and unique indexes to enforce uniqueness.

#### Custom Domain Verification

Custom domain activation requires ownership verification.

The intended process uses:

- DNS CNAME verification.
- SHA-256 hashed TXT verification tokens.
- Cloudflare for SaaS custom hostname configuration.

A domain must not become active merely because a merchant entered it in Store Settings.

Verify ownership before enabling traffic routing.

---

## 6. Dashboard Navigation Rules

The merchant dashboard must follow this navigation hierarchy:

```text
├── Overview
├── Products
├── My Storefront
├── Orders
├── Customers
├── Sales & Growth
│   ├── Analytics
│   └── My VendTag
├── Staff Management
├── Store Settings
└── Subscription & Billing
```

### Navigation Constraints

1. Products includes inventory management.
2. There must be no separate Inventory navigation item.
3. My Storefront must appear directly above Orders.
4. There must be no separate Online Store navigation section.
5. There must be no separate Delivery navigation section.
6. VendTag management belongs under Sales & Growth.
7. Custom domains and WhatsApp number configuration belong in Store Settings.
8. Subscription history and plan information belong under Subscription & Billing.

Shipping information, fees, and delivery arrangements may be handled through appropriate store settings and order details.

Do not introduce additional navigation sections without an approved product requirement.

---

## 7. Engineering Standards & Code Quality

### 7.1 TypeScript

- Use TypeScript strict mode.
- Avoid `any`.
- Define explicit types for database records, API contracts, Server Actions, and component props.
- Avoid unsafe type assertions.
- Keep database types synchronized with the actual schema.

### 7.2 Architecture

Maintain separation between:

**UI Presentation**

```text
/components/ui
/components/storefront
/components/dashboard
/components/admin
/components/affiliate
```

**Application Actions and Domain Logic**

```text
/actions
/lib/services
/lib/validations
/lib/utils
```

**Supabase Clients and Database Access**

```text
/lib/supabase
```

Adapt the structure to the existing project where appropriate.

Do not reorganize the entire codebase unnecessarily.

### 7.3 Server-Side Validation

Use Zod or an existing equivalent validation system for untrusted client inputs.

Validate:

- Required fields.
- Data types.
- String lengths.
- Numeric ranges.
- UUIDs.
- Email addresses.
- URLs.
- Phone numbers.
- Permissions.
- Store ownership.
- Product availability.
- Monetary values.

Client-side validation improves usability but never replaces server-side validation.

### 7.4 Financial Integrity

- PostgreSQL `numeric` should be used for monetary values where appropriate.
- Do not use JavaScript floating-point arithmetic as the authoritative source of financial calculations.
- Calculate financial totals on the server or within trusted database operations.
- Never trust client-submitted prices or payment statuses.
- Keep immutable historical records where financial auditability is required.
- Do not treat localStorage as a source of truth for financial or subscription records.

### 7.5 Resilient UI

Every data-driven screen should provide appropriate:

- Loading states.
- Empty states.
- Error states.
- Retry or recovery actions where useful.
- Clear configuration warnings.
- Responsive layouts.

Use Next.js loading and error boundaries where appropriate.

Examples include:

- `loading.tsx`
- `error.tsx`
- `not-found.tsx`

Do not add decorative or unnecessary loading screens where they do not improve the experience.

### 7.6 Security and Secrets

- Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser.
- Never expose the Supabase service-role key.
- Never expose admin secrets.
- Never expose private API keys.
- Keep server-only environment variables in server-side code.
- Validate authentication and authorization on every protected operation.
- Do not rely on middleware alone for database authorization.
- Do not expose sensitive information in error messages or logs.

### 7.7 Database Migrations

- Use version-controlled migrations.
- Keep migrations incremental and understandable.
- Avoid destructive schema changes without explicit approval.
- Do not silently drop tables, columns, policies, functions, or existing data.
- Before a destructive migration, explain what will change, why it is necessary, and what data or functionality could be affected.
- Obtain approval before executing destructive changes.
- Ensure new migrations do not accidentally weaken existing RLS policies or permissions.

### 7.8 Testing

Test critical business logic and security boundaries.

Prioritize:

- Store ownership.
- Tenant isolation.
- Staff permissions.
- Subscription expiry.
- Storefront publication eligibility.
- WhatsApp checkout message generation.
- Order creation.
- Product ownership validation.
- Commission qualification.
- Commission reversal integrity.
- Withdrawal reservations.
- VendTag redirects and rate limiting.
- Invitation acceptance.
- Superadmin authorization.

Test both authorized and unauthorized access paths.

---

## 8. Deployment & Cloudflare Architecture

### 8.1 Deployment

The intended deployment architecture is:

- Next.js App Router.
- OpenNext for Cloudflare.
- Cloudflare Workers.
- Cloudflare DNS.
- Cloudflare SSL.
- Cloudflare for SaaS for custom merchant domains.

Use the existing project's deployment configuration.

Do not assume every Node.js package or API is compatible with the Cloudflare Workers runtime.

Verify compatibility before introducing dependencies that require unsupported Node.js features.

### 8.2 Supabase Connectivity

Supabase is the primary database and backend service.

Use supported Supabase client libraries and connection methods.

For direct PostgreSQL connections from serverless environments, use an appropriate pooled connection strategy, such as Supavisor transaction pooling, where required.

Do not assume that every database operation should use a direct PostgreSQL connection.

Supabase Auth and PostgREST requests should use their supported HTTPS APIs where appropriate.

Never expose database connection strings or privileged credentials to the browser.

### 8.3 Environment Configuration

Maintain separate environment configurations for development and production.

Examples of server-side secrets may include:

```text
SUPABASE_SERVICE_ROLE_KEY
SUPABASE_DB_URL
RESEND_API_KEY
```

Examples of public configuration may include:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
```

Only expose values that are explicitly intended to be public.

Never commit secrets to Git.

---

## 9. Performance, Scalability & Cost Management

Vendbaze should be built with a strong focus on keeping infrastructure costs minimal.

### Cost Principles

1. Prefer managed services already included in the chosen stack.
2. Avoid introducing additional infrastructure without a clear need.
3. Avoid unnecessary background workers and scheduled jobs.
4. Avoid redundant database queries.
5. Use pagination for large datasets.
6. Optimize images and use appropriate image formats.
7. Avoid fetching entire tables when only a subset is required.
8. Use database indexes for frequently queried fields.
9. Use caching where safe, but never allow stale authorization or subscription checks to expose protected data.
10. Avoid overengineering for hypothetical future requirements.

### Performance Principles

- Use Server Components by default.
- Use Client Components only where interactivity requires them.
- Avoid unnecessary client-side JavaScript.
- Optimize storefront loading.
- Use efficient database queries.
- Avoid excessive polling.
- Use appropriate cache invalidation.
- Keep public storefront responses lightweight.

---

## 10. Strict AI Agent Workflow & Implementation Rules

All AI agents working on Vendbaze must follow these rules.

### 10.1 Understand Before Changing

Before implementing a feature:

1. Inspect the existing project structure.
2. Read the relevant files.
3. Understand the current implementation.
4. Identify the exact files and database objects affected.
5. Check whether the feature already exists.
6. Explain any important architectural implications.

Do not assume the codebase matches an earlier description or proposed architecture.

The actual project files and applied database migrations must be inspected before making implementation decisions.

### 10.2 Preserve Confirmed Requirements

Do not silently change confirmed product decisions.

In particular:

- V1 checkout remains WhatsApp-only.
- V1 has no online payment gateway.
- Customers do not need accounts.
- WhatsApp checkout does not create an order.
- WhatsApp checkout does not confirm payment.
- WhatsApp checkout does not deduct inventory.
- Merchants manually record orders.
- Subscription activation and renewal are manually managed by superadmins.
- Expired subscriptions do not delete merchant data.
- Inventory remains inside Products.
- My Storefront remains directly above Orders.
- VendTag remains under Sales & Growth.

### 10.3 Do Not Overengineer

- Do not add features that have not been requested or approved.
- Do not build speculative V2 functionality into V1.
- Do not introduce unnecessary services or packages.
- Do not create abstractions that make simple features harder to maintain.
- Prefer the simplest secure implementation that meets the requirement.

### 10.4 Documentation-Only Requests

If asked to review, update, or write documentation:

- Work on the documentation.
- Do not automatically implement the documented features.
- Do not modify application code or database schemas unless explicitly requested.

### 10.5 Destructive or High-Impact Changes

Before making changes that could destroy data, alter security boundaries, or materially change product behaviour:

1. Explain the proposed change.
2. Identify the affected files, tables, policies, or functions.
3. Explain potential consequences.
4. Obtain explicit approval.

This applies especially to:

- Dropping tables or columns.
- Resetting databases.
- Removing migrations.
- Changing RLS policies.
- Modifying subscription rules.
- Changing authentication behaviour.
- Changing tenant isolation.
- Introducing payment processing.
- Altering commission or withdrawal rules.

### 10.6 Implementation and Verification

After implementing a feature:

- Summarize what changed.
- Identify the files modified.
- Explain any required environment variables or manual configuration.
- Run relevant checks where possible.
- Report errors honestly.
- Do not claim something works unless it has been tested or verified.
- Do not hide unresolved issues.

### 10.7 Step-by-Step Collaboration

When working with the project owner:

- Give clear, practical explanations.
- Break complex tasks into manageable steps.
- Avoid overwhelming instructions.
- Explain important commands before asking the user to run them.
- Do not assume that a migration, deployment, or external service configuration has already been completed.
- Wait for confirmation when a user must perform a manual step.

---

## 11. V1 Scope Restrictions

The following are explicitly outside Vendbaze V1 unless the product owner approves a scope change:

- Online payment gateways.
- Paystack integration.
- Split payments.
- Merchant payment subaccounts.
- Automated payment verification.
- Payment webhooks.
- Customer registration.
- Customer login.
- Customer account management.
- Automatic order creation from WhatsApp checkout.
- Automatic inventory deduction from WhatsApp checkout.
- Automatic customer-to-merchant settlement.

Do not implement these features based on assumptions about future requirements.

The architecture may remain extensible, but V1 must remain focused on the confirmed WhatsApp-first business model.

---

## 12. Source of Truth & Decision Priority

When instructions appear to conflict, follow this priority:

1. Explicit, latest decisions from the product owner.
2. Confirmed requirements in this document.
3. Existing approved architecture and database migrations.
4. Existing application implementation, where it does not contradict confirmed requirements.
5. General engineering conventions.

Do not treat an old implementation, generated code, or an AI agent's previous suggestion as approval to override a confirmed product decision.

If two confirmed requirements conflict, stop and explain the conflict instead of choosing one silently.

---

**End of Vendbaze AI Agent Guidelines & Architecture Blueprint.**