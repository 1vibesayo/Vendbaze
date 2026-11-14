import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ActiveTableOfContents from "../privacy-policy/ActiveTableOfContents";

export const metadata: Metadata = {
  title: "Vendbaze - Terms of Service",
  description:
    "Read the terms and conditions governing your use of Vendbaze, including merchant accounts, online stores, payments, subscriptions, and customer purchases.",
};

const sections = [
  {
    id: "introduction",
    title: "1. Introduction",
    content: (
      <>
        <p>
          Welcome to Vendbaze. These Terms of Service ("Terms") govern your
          access to and use of the Vendbaze website, platform, applications,
          and related services.
        </p>
        <p>
          Vendbaze ("we", "our", or "us") provides tools that allow businesses
          and individuals to create, manage, and operate online stores, sell
          physical and digital products, manage orders, and grow their
          businesses.
        </p>
        <p>
          By accessing or using Vendbaze, you agree to be bound by these Terms.
          If you do not agree with any part of these Terms, you should not use
          our platform.
        </p>
        <p>
          These Terms apply to merchants, customers, affiliates, and other
          individuals who interact with Vendbaze or its services.
        </p>
      </>
    ),
  },
  {
    id: "definitions",
    title: "2. Definitions",
    content: (
      <>
        <p>For the purposes of these Terms:</p>
        <ul>
          <li>
            <strong>Vendbaze:</strong> Refers to the platform and services
            operated under the Vendbaze name.
          </li>
          <li>
            <strong>Merchant:</strong> An individual or business that
            registers on Vendbaze to create and operate an online store.
          </li>
          <li>
            <strong>Customer:</strong> An individual who visits or purchases
            products from a Vendbaze-powered store.
          </li>
          <li>
            <strong>Store:</strong> An online storefront created and managed
            by a merchant using Vendbaze.
          </li>
          <li>
            <strong>Products:</strong> Physical or digital goods listed for
            sale through a merchant's store.
          </li>
          <li>
            <strong>Services:</strong> The features and functionality provided
            by Vendbaze.
          </li>
          <li>
            <strong>Account:</strong> A registered user profile used to access
            Vendbaze services.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "eligibility",
    title: "3. Eligibility",
    content: (
      <>
        <p>
          You must have the legal capacity to enter into a binding agreement
          under applicable law to register for and use Vendbaze.
        </p>
        <p>
          If you register or use Vendbaze on behalf of a business or
          organisation, you confirm that you have the authority to accept
          these Terms on its behalf.
        </p>
        <p>
          You must provide accurate information during registration and
          maintain accurate account information while using the platform.
        </p>
        <p>
          We reserve the right to restrict access where we reasonably believe
          that an account does not meet applicable eligibility requirements.
        </p>
      </>
    ),
  },
  {
    id: "accounts",
    title: "4. Merchant Accounts and Registration",
    content: (
      <>
        <p>
          Merchants must create an account before accessing the merchant
          dashboard and store management features.
        </p>
        <p>
          During registration, you may be required to provide your name,
          email address, phone number, business information, and other
          information necessary to establish your account.
        </p>
        <h3>4.1 Email verification</h3>
        <p>
          New merchant accounts may be required to verify their email
          addresses using a one-time verification code before registration
          is completed.
        </p>
        <h3>4.2 Account security</h3>
        <p>
          You are responsible for maintaining the confidentiality of your
          login credentials and protecting access to your account.
        </p>
        <p>You agree to:</p>
        <ul>
          <li>Provide accurate and up-to-date registration information.</li>
          <li>Keep your account credentials secure.</li>
          <li>Notify us if you suspect unauthorised access to your account.</li>
          <li>Use your account only for lawful business activities.</li>
          <li>Take responsibility for activities performed through your account.</li>
        </ul>
        <p>
          You must not sell, transfer, or share account access in a way that
          compromises platform security or violates these Terms.
        </p>
      </>
    ),
  },
  {
    id: "platform-services",
    title: "5. Vendbaze Services",
    content: (
      <>
        <p>
          Vendbaze provides tools and infrastructure designed to help
          merchants establish and operate online businesses.
        </p>
        <p>Depending on the merchant's subscription plan, services may include:</p>
        <ul>
          <li>Online store creation and management.</li>
          <li>Product listing and inventory management.</li>
          <li>Physical and digital product sales.</li>
          <li>Order management and order tracking.</li>
          <li>Customer checkout and payment integrations.</li>
          <li>Store themes and customisation.</li>
          <li>Store analytics and sales reporting.</li>
          <li>Discount and promotional management.</li>
          <li>Custom domain support where available.</li>
          <li>VendTag NFC functionality where available.</li>
          <li>Marketing and affiliate-related tools where available.</li>
        </ul>
        <p>
          Features, usage limits, and availability depend on your selected
          subscription plan and the current platform offering.
        </p>
        <p>
          We may introduce, modify, improve, or discontinue certain features
          as Vendbaze develops, subject to applicable legal obligations.
        </p>
      </>
    ),
  },
  {
    id: "subscriptions",
    title: "6. Subscription Plans and Fees",
    content: (
      <>
        <p>
          Vendbaze offers different subscription plans that determine the
          features and resources available to merchants.
        </p>
        <p>
          Each plan has its own pricing, billing period, feature limits, and
          eligibility requirements. Current subscription prices and plan
          details are displayed on the Vendbaze platform.
        </p>
        <h3>6.1 Free plan</h3>
        <p>
          The Free plan provides access to selected store creation and
          management features subject to the limitations displayed on
          Vendbaze.
        </p>
        <p>
          Free accounts do not automatically include features reserved for
          paid subscription plans.
        </p>
        <h3>6.2 Paid subscriptions</h3>
        <p>
          Paid plans provide additional features and resources according to
          the selected subscription tier.
        </p>
        <p>
          Subscription payments must be completed using the payment methods
          made available by Vendbaze.
        </p>
        <p>
          Where subscription payments require manual verification, access to
          paid features may only be activated after payment has been confirmed
          by Vendbaze.
        </p>
        <h3>6.3 Subscription periods</h3>
        <p>
          Depending on availability, merchants may choose monthly, quarterly,
          bi-annual, or annual subscription periods.
        </p>
        <p>
          Subscription fees are payable for the selected period and are
          subject to the pricing displayed at the time of purchase.
        </p>
        <h3>6.4 Failed renewals and grace periods</h3>
        <p>
          Where an automatic recurring subscription renewal is supported and
          a renewal payment fails, an applicable grace period may be provided
          before paid features or store access are restricted.
        </p>
        <p>
          Any applicable grace period and payment requirements will be
          communicated through the platform.
        </p>
        <h3>6.5 Changes to subscription pricing</h3>
        <p>
          We may revise subscription prices or plan features from time to
          time. Where changes affect existing paid subscriptions, we will
          provide notice where required by applicable law or our subscription
          arrangements.
        </p>
      </>
    ),
  },
  {
    id: "store-availability",
    title: "7. Store Access, Suspension and Subscription Expiry",
    content: (
      <>
        <p>
          Access to certain store features depends on your subscription
          status and compliance with these Terms.
        </p>
        <p>
          If a paid subscription expires without renewal, the affected store
          may be unpublished or restricted according to the applicable plan
          and subscription policy.
        </p>
        <p>
          Where a store becomes unpublished because of subscription expiry,
          its existing information may be retained in accordance with our
          data retention practices.
        </p>
        <p>
          We may restrict, suspend, or terminate access to an account or store
          where we reasonably believe that:
        </p>
        <ul>
          <li>The account has violated these Terms.</li>
          <li>The merchant is engaged in fraudulent or unlawful activity.</li>
          <li>The account poses a security or operational risk.</li>
          <li>Required payments remain outstanding.</li>
          <li>We are legally required to restrict the account.</li>
        </ul>
        <p>
          Where reasonably possible and legally permitted, we will provide
          notice and an opportunity to address the issue before taking
          significant action.
        </p>
      </>
    ),
  },
  {
    id: "merchant-responsibilities",
    title: "8. Merchant Responsibilities",
    content: (
      <>
        <p>
          Merchants are responsible for the products, services, content, and
          business activities conducted through their Vendbaze-powered stores.
        </p>
        <p>As a merchant, you agree to:</p>
        <ul>
          <li>Provide accurate product descriptions and pricing.</li>
          <li>Ensure that products offered for sale are lawful.</li>
          <li>Maintain accurate stock and product availability information.</li>
          <li>Fulfil confirmed customer orders.</li>
          <li>Provide appropriate customer support.</li>
          <li>Handle customer complaints and order disputes responsibly.</li>
          <li>Comply with applicable consumer protection laws.</li>
          <li>Respect intellectual property and privacy rights.</li>
          <li>Maintain accurate business and payment information.</li>
          <li>Provide accurate delivery and fulfilment information.</li>
        </ul>
        <p>
          Merchants are responsible for ensuring that their business
          operations comply with applicable tax, licensing, consumer
          protection, and other regulatory requirements.
        </p>
        <p>
          Vendbaze provides the tools to operate an online store but does not
          become the seller of products listed by independent merchants.
        </p>
      </>
    ),
  },
  {
    id: "products",
    title: "9. Products and Listings",
    content: (
      <>
        <p>
          Merchants may list physical and digital products for sale through
          their stores, subject to platform functionality and applicable laws.
        </p>
        <h3>9.1 Product accuracy</h3>
        <p>
          Merchants must ensure that product titles, descriptions, images,
          prices, variations, and availability information are accurate and
          not misleading.
        </p>
        <h3>9.2 Physical products</h3>
        <p>
          Merchants selling physical products are responsible for inventory
          management, packaging, delivery arrangements, fulfilment, and
          providing customers with accurate delivery information.
        </p>
        <p>
          Vendbaze may provide tools to manage product stock and automatically
          update inventory when eligible orders are confirmed as paid.
        </p>
        <h3>9.3 Digital products</h3>
        <p>
          Merchants selling digital products are responsible for ensuring
          that uploaded files are lawful, accurate, and properly licensed.
        </p>
        <p>
          Merchants must ensure that they have the necessary rights to
          distribute digital content and must not upload malicious,
          infringing, or unauthorised material.
        </p>
        <p>
          Merchants are responsible for the accuracy and quality of their
          digital products and any download instructions or customer notes
          supplied with them.
        </p>
        <h3>9.4 Prohibited products</h3>
        <p>
          Merchants must not use Vendbaze to sell illegal goods, counterfeit
          products, stolen property, prohibited substances, or other products
          that violate applicable laws or our platform policies.
        </p>
        <p>
          We reserve the right to remove listings or restrict stores that
          contain prohibited or unlawful products.
        </p>
      </>
    ),
  },
  {
    id: "orders",
    title: "10. Orders, Fulfilment and Customer Transactions",
    content: (
      <>
        <p>
          Customers may place orders through merchant storefronts powered by
          Vendbaze.
        </p>
        <p>
          Merchants are responsible for reviewing, accepting, processing,
          and fulfilling orders received through their stores.
        </p>
        <p>
          An order confirmation does not necessarily mean that a payment has
          been successfully completed. Payment status is determined by the
          relevant payment provider and the transaction information made
          available to the platform.
        </p>
        <p>
          Merchants must not knowingly mark unpaid orders as paid or provide
          products or services based on fraudulent payment confirmations.
        </p>
        <p>
          Customers are responsible for providing accurate contact,
          billing, and delivery information when placing orders.
        </p>
        <p>
          Vendbaze provides order management functionality but is not a party
          to the underlying sale between an independent merchant and their
          customer.
        </p>
      </>
    ),
  },
  {
    id: "payments",
    title: "11. Payments and Transaction Processing",
    content: (
      <>
        <p>
          Vendbaze integrates with third-party payment providers, including
          Paystack, to facilitate customer payments and merchant settlements.
        </p>
        <h3>11.1 Customer payments</h3>
        <p>
          Customers may pay for products through the payment methods made
          available by the merchant's store.
        </p>
        <p>
          Payments are processed by the relevant payment provider under its
          own terms and policies.
        </p>
        <h3>11.2 Merchant settlements</h3>
        <p>
          Vendbaze may use payment splitting functionality to facilitate the
          allocation of customer payments between the platform and eligible
          merchants.
        </p>
        <p>
          Merchant settlement is subject to the payment provider's processing
          procedures, settlement rules, verification requirements, and
          applicable transaction conditions.
        </p>
        <h3>11.3 Payment fees</h3>
        <p>
          Payment processing charges, platform fees, and other applicable
          transaction costs may apply. Relevant fees will be communicated
          through the platform or the applicable payment provider.
        </p>
        <h3>11.4 Payment disputes</h3>
        <p>
          Merchants are responsible for responding to customer payment
          disputes, chargebacks, refund requests, and transaction-related
          complaints concerning their products.
        </p>
        <p>
          Payment providers may independently investigate, reverse, delay,
          or withhold transactions in accordance with their own terms and
          applicable laws.
        </p>
      </>
    ),
  },
  {
    id: "refunds",
    title: "12. Refunds, Returns and Cancellations",
    content: (
      <>
        <p>
          Merchants are responsible for establishing and communicating
          appropriate refund, return, exchange, and cancellation policies
          for products sold through their stores.
        </p>
        <p>
          Merchants must ensure that their policies comply with applicable
          consumer protection laws and any requirements imposed by their
          payment providers.
        </p>
        <p>
          Customers should direct product-related refund, return, exchange,
          and cancellation requests to the merchant from whom they purchased.
        </p>
        <p>
          Nothing in these Terms removes any consumer rights that cannot
          lawfully be excluded under applicable law.
        </p>
        <p>
          Vendbaze may assist with platform-related payment or technical
          issues but does not guarantee the outcome of disputes between
          merchants and customers.
        </p>
      </>
    ),
  },
  {
    id: "customer-responsibilities",
    title: "13. Customer Responsibilities",
    content: (
      <>
        <p>
          Customers using Vendbaze-powered stores agree to:
        </p>
        <ul>
          <li>Provide accurate information when placing orders.</li>
          <li>Use valid payment methods authorised for their use.</li>
          <li>Review product descriptions and merchant policies before purchasing.</li>
          <li>Use purchased products only in accordance with applicable licences.</li>
          <li>Avoid fraudulent purchases, payment abuse, and unlawful activities.</li>
          <li>Contact the merchant regarding product and order-related concerns.</li>
        </ul>
        <p>
          Customers must not attempt to gain unauthorised access to merchant
          accounts, digital products, platform systems, or other restricted
          resources.
        </p>
      </>
    ),
  },
  {
    id: "digital-content",
    title: "14. Digital Product Access and Downloads",
    content: (
      <>
        <p>
          Digital products purchased through Vendbaze-powered stores may be
          made available through download links or other delivery methods
          supported by the platform.
        </p>
        <p>
          Access to digital products may depend on successful payment
          confirmation and the merchant's product delivery settings.
        </p>
        <p>
          Customers must not redistribute, resell, reproduce, or publicly
          distribute purchased digital content unless the merchant or
          applicable rights holder has authorised such use.
        </p>
        <p>
          Merchants are responsible for ensuring that their digital products
          include appropriate usage rights and licensing information.
        </p>
        <p>
          Vendbaze is not responsible for the intellectual property ownership
          or licensing accuracy of content uploaded by independent merchants.
        </p>
      </>
    ),
  },
  {
    id: "discounts",
    title: "15. Discounts and Promotions",
    content: (
      <>
        <p>
          Vendbaze may provide merchants with tools to create discount codes,
          promotional offers, and other sales incentives.
        </p>
        <p>
          Merchants are responsible for configuring accurate discount terms,
          eligibility conditions, expiration dates, and applicable product
          restrictions.
        </p>
        <p>
          Merchants must ensure that promotions are not misleading and comply
          with applicable advertising and consumer protection requirements.
        </p>
        <p>
          Vendbaze reserves the right to restrict promotional activities that
          are fraudulent, abusive, or inconsistent with platform policies.
        </p>
      </>
    ),
  },
  {
    id: "affiliates",
    title: "16. Affiliate Programme",
    content: (
      <>
        <p>
          Vendbaze may operate an affiliate programme that allows approved
          participants to earn commissions by referring merchants to the
          platform.
        </p>
        <p>
          Participation is subject to the eligibility requirements, referral
          rules, commission structure, and payout conditions communicated
          through the affiliate programme.
        </p>
        <h3>16.1 Referral eligibility</h3>
        <p>
          Commissions are earned only from referrals that satisfy the
          programme's applicable eligibility and subscription requirements.
        </p>
        <p>
          Self-referrals, fraudulent registrations, misleading promotional
          activities, and other forms of referral manipulation may result in
          rejected commissions or account suspension.
        </p>
        <h3>16.2 Withdrawals and payouts</h3>
        <p>
          Affiliate withdrawals are subject to earnings verification,
          submission of accurate bank details, and confirmation of the
          intended payout account.
        </p>
        <p>
          Eligible withdrawal requests may be processed within 24 hours of
          a working day after the required verification and approval,
          subject to payment processing conditions.
        </p>
        <h3>16.3 Programme changes</h3>
        <p>
          Vendbaze may update affiliate commission rates, eligibility rules,
          and programme conditions. Changes will be communicated through the
          platform where applicable.
        </p>
        <p>
          We may suspend or terminate participation where fraudulent or
          abusive activity is identified.
        </p>
      </>
    ),
  },
  {
    id: "vendtag",
    title: "17. VendTag and NFC Services",
    content: (
      <>
        <p>
          Vendbaze may provide merchants with VendTag, an NFC-enabled feature
          that connects physical NFC tags to online destinations selected
          by merchants.
        </p>
        <p>
          Merchants are responsible for ensuring that their configured
          destinations are lawful, accurate, safe, and under their control
          or properly authorised for use.
        </p>
        <p>
          Vendbaze is not responsible for the content, availability, or
          security of external destinations selected by merchants.
        </p>
        <p>
          We may restrict or disable redirects that lead to malicious,
          fraudulent, unlawful, or prohibited destinations.
        </p>
      </>
    ),
  },
  {
    id: "intellectual-property",
    title: "18. Intellectual Property",
    content: (
      <>
        <p>
          Vendbaze and its associated platform materials, including its
          branding, logos, software, interface designs, platform code, and
          original content, are owned by or licensed to Vendbaze and are
          protected by applicable intellectual property laws.
        </p>
        <p>
          You may not reproduce, copy, distribute, modify, reverse engineer,
          or commercially exploit our intellectual property without prior
          written permission, except where permitted by law.
        </p>
        <h3>18.1 Merchant content</h3>
        <p>
          Merchants retain ownership of the product descriptions, images,
          videos, branding, digital files, and other content they upload to
          their stores.
        </p>
        <p>
          By uploading content, you grant Vendbaze a limited, non-exclusive
          licence to host, store, display, reproduce, and process that content
          only as reasonably necessary to operate, provide, and improve the
          services you use.
        </p>
        <p>
          This licence does not transfer ownership of your content to
          Vendbaze.
        </p>
        <h3>18.2 Intellectual property complaints</h3>
        <p>
          If you believe that content available through Vendbaze infringes
          your intellectual property rights, contact us with relevant
          information so that we can review the complaint.
        </p>
        <p>
          We may remove or restrict access to content where appropriate or
          where required by law.
        </p>
      </>
    ),
  },
  {
    id: "prohibited-activities",
    title: "19. Prohibited Activities",
    content: (
      <>
        <p>
          You must not use Vendbaze for unlawful, fraudulent, abusive, or
          harmful activities.
        </p>
        <p>Prohibited activities include:</p>
        <ul>
          <li>Selling illegal, stolen, counterfeit, or prohibited products.</li>
          <li>Engaging in fraud, scams, or deceptive business practices.</li>
          <li>Uploading malicious software or harmful files.</li>
          <li>Infringing another person's intellectual property rights.</li>
          <li>Collecting personal information without appropriate authority.</li>
          <li>Attempting to bypass platform security or access restrictions.</li>
          <li>Interfering with platform infrastructure or functionality.</li>
          <li>Manipulating orders, payments, referrals, or affiliate earnings.</li>
          <li>Using Vendbaze to distribute spam or unlawful content.</li>
          <li>Impersonating another person or business.</li>
        </ul>
        <p>
          We may investigate suspected violations and take appropriate
          action, including removing content, restricting features, suspending
          accounts, or terminating access.
        </p>
      </>
    ),
  },
  {
    id: "third-party-services",
    title: "20. Third-Party Services",
    content: (
      <>
        <p>
          Vendbaze relies on third-party services and integrations to provide
          certain platform features.
        </p>
        <p>These may include:</p>
        <ul>
          <li>Paystack for payment processing and settlement services.</li>
          <li>Supabase for authentication, database, and storage infrastructure.</li>
          <li>Cloudflare for infrastructure and content delivery.</li>
          <li>Other service providers that support platform operations.</li>
        </ul>
        <p>
          Your use of third-party services may also be subject to their own
          terms, policies, and requirements.
        </p>
        <p>
          Vendbaze does not control every aspect of third-party services and
          is not responsible for interruptions or failures caused by
          independent providers, except where liability cannot lawfully be
          excluded.
        </p>
      </>
    ),
  },
  {
    id: "privacy",
    title: "21. Privacy and Personal Information",
    content: (
      <>
        <p>
          Your use of Vendbaze is also governed by our Privacy Policy, which
          explains how we collect, process, store, and protect personal
          information.
        </p>
        <p>
          Merchants are responsible for handling their customers' personal
          information lawfully and providing appropriate privacy information
          for their businesses.
        </p>
        <p>
          By using Vendbaze, you agree to comply with applicable data
          protection and privacy requirements.
        </p>
        <p>
          Please review our{" "}
          <Link
            href="/privacy-policy"
            className="font-medium text-[#F26A21] hover:underline"
          >
            Privacy Policy
          </Link>{" "}
          for further information.
        </p>
      </>
    ),
  },
  {
    id: "availability",
    title: "22. Platform Availability and Maintenance",
    content: (
      <>
        <p>
          We aim to keep Vendbaze available and functioning reliably.
          However, uninterrupted access cannot be guaranteed.
        </p>
        <p>
          Platform availability may be affected by maintenance, infrastructure
          issues, third-party service interruptions, security incidents,
          network failures, or circumstances beyond our reasonable control.
        </p>
        <p>
          We may temporarily suspend access to certain services to perform
          maintenance, deploy updates, address security issues, or improve
          platform performance.
        </p>
        <p>
          Where reasonably possible, we will provide advance notice of
          significant planned interruptions.
        </p>
      </>
    ),
  },
  {
    id: "disclaimers",
    title: "23. Disclaimers",
    content: (
      <>
        <p>
          Vendbaze is provided on an "as available" basis, subject to the
          warranties and obligations that cannot be excluded under applicable
          law.
        </p>
        <p>
          We do not guarantee that:
        </p>
        <ul>
          <li>The platform will always be available without interruption.</li>
          <li>The platform will be completely free from errors or defects.</li>
          <li>Merchants will achieve particular sales or business results.</li>
          <li>Customers will purchase products listed by merchants.</li>
          <li>Third-party payment or infrastructure services will always operate without interruption.</li>
        </ul>
        <p>
          Vendbaze does not guarantee the quality, legality, accuracy, or
          suitability of products sold by independent merchants.
        </p>
        <p>
          Merchants remain responsible for their businesses and the products
          they offer to customers.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "24. Limitation of Liability",
    content: (
      <>
        <p>
          To the maximum extent permitted by applicable law, Vendbaze will
          not be liable for indirect, incidental, special, consequential, or
          punitive damages arising from the use of or inability to use the
          platform.
        </p>
        <p>
          This includes, where legally permissible, loss of profits, loss of
          business opportunities, loss of anticipated revenue, loss of data,
          or business interruption.
        </p>
        <p>
          Vendbaze is not responsible for disputes arising directly between
          merchants and customers concerning product quality, delivery,
          refunds, warranties, or other aspects of an underlying sale.
        </p>
        <p>
          Nothing in these Terms excludes or limits liability where such
          exclusion or limitation is prohibited by applicable law, including
          liability for fraud, wilful misconduct, or other non-excludable
          obligations.
        </p>
      </>
    ),
  },
  {
    id: "indemnification",
    title: "25. Indemnification",
    content: (
      <>
        <p>
          To the extent permitted by applicable law, you agree to indemnify
          and hold Vendbaze and its representatives harmless from claims,
          liabilities, damages, losses, and reasonable expenses arising from:
        </p>
        <ul>
          <li>Your violation of these Terms.</li>
          <li>Your unlawful use of the platform.</li>
          <li>Products or content you upload or sell.</li>
          <li>Your infringement of another person's rights.</li>
          <li>Your business activities or dealings with customers.</li>
          <li>Your failure to comply with applicable laws and regulations.</li>
        </ul>
        <p>
          This provision applies only to the extent permitted by applicable
          law and does not remove any legal rights you may have.
        </p>
      </>
    ),
  },
  {
    id: "termination",
    title: "26. Termination",
    content: (
      <>
        <p>
          You may stop using Vendbaze and request the closure of your account
          in accordance with the available account procedures.
        </p>
        <p>
          We may suspend or terminate your access where you materially
          violate these Terms, engage in unlawful activity, create security
          risks, or where continued provision of services is no longer
          reasonably possible.
        </p>
        <p>
          Upon termination, access to certain platform features and
          storefronts may be removed or restricted.
        </p>
        <p>
          Termination does not automatically remove information that we are
          legally required or otherwise permitted to retain.
        </p>
        <p>
          Provisions that by their nature should continue after termination,
          including intellectual property, liability, indemnification, and
          dispute-related provisions, will remain applicable.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "27. Changes to These Terms",
    content: (
      <>
        <p>
          We may update these Terms from time to time to reflect changes in
          our platform, business operations, services, or applicable laws.
        </p>
        <p>
          When we make changes, we will update the effective date displayed
          on this page.
        </p>
        <p>
          Where significant changes affect your rights or obligations, we
          will provide additional notice where required by applicable law.
        </p>
        <p>
          Your continued use of Vendbaze after updated Terms become effective
          constitutes acceptance of the revised Terms, to the extent permitted
          by law.
        </p>
      </>
    ),
  },
  {
    id: "governing-law",
    title: "28. Governing Law and Disputes",
    content: (
      <>
        <p>
          These Terms are governed by and interpreted in accordance with the
          laws of the Federal Republic of Nigeria, without prejudice to any
          mandatory consumer protection or other legal rights that apply.
        </p>
        <p>
          If a dispute arises from your use of Vendbaze, we encourage you to
          contact us first so that we can attempt to resolve the matter
          amicably.
        </p>
        <p>
          Where a dispute cannot be resolved informally, it may be referred
          to the competent courts of Nigeria, subject to applicable law.
        </p>
      </>
    ),
  },
  {
    id: "contact",
    title: "29. Contact Us",
    content: (
      <>
        <p>
          If you have questions, concerns, or complaints regarding these
          Terms or your use of Vendbaze, please contact us:
        </p>

        <div className="mt-5 rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] p-5">
          <p className="font-semibold text-[#222222]">Vendbaze</p>
          <p>
            Email:{" "}
            <a
              href="mailto:vendbaze@gmail.com"
              className="font-medium text-[#F26A21] hover:underline"
            >
              vendbaze@gmail.com
            </a>
          </p>
          <p>
            Website:{" "}
            <a
              href="https://vendbaze.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#F26A21] hover:underline"
            >
              vendbaze.com
            </a>
          </p>
        </div>
      </>
    ),
  },
];

export default function TermsOfServicePage() {
  return (
    <main className="min-h-screen bg-white text-[#171717]">
      {/* Header */}
      <header className="border-b border-[#EEEEEE]">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center">
            <Image
              src="/vendbaze-logo.png"
              alt="Vendbaze"
              width={150}
              height={45}
              priority
              className="h-9 w-auto object-contain"
            />
          </Link>

          <Link
            href="/"
            className="text-sm font-medium text-[#666666] transition hover:text-[#F26A21]"
          >
            Back to home
          </Link>
        </div>
      </header>

      {/* Page heading */}
      <section className="border-b border-[#EEEEEE] bg-[#FAFAFA]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Terms of Service
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-7 text-[#666666]">
            These terms explain the rules, responsibilities, and conditions
            that apply when you use Vendbaze and its services.
          </p>

          <p className="mt-6 text-sm text-[#888888]">
            Effective date: November 12, 2026
          </p>
        </div>
      </section>

      {/* Terms content */}
      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[240px_minmax(0,760px)] lg:gap-20 lg:py-20">
        {/* Active table of contents */}
        <ActiveTableOfContents sections={sections} />

        {/* Main content */}
        <article className="min-w-0">
          <p className="mb-10 text-sm leading-7 text-[#555555]">
            Please read these Terms of Service carefully before using
            Vendbaze. They describe your rights and responsibilities as a
            merchant, customer, affiliate, or other platform user.
          </p>

          <div className="space-y-12">
            {sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-10 border-b border-[#EEEEEE] pb-10 last:border-0"
              >
                <h2 className="mb-5 text-xl font-bold tracking-tight sm:text-2xl">
                  {section.title}
                </h2>

                <div className="space-y-4 text-[14px] leading-7 text-[#404040] [&_h3]:mt-7 [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-[#222222] [&_li]:relative [&_li]:pl-5 [&_li]:before:absolute [&_li]:before:left-1 [&_li]:before:text-[#F26A21] [&_li]:before:content-['•'] [&_strong]:font-semibold [&_strong]:text-[#222222] [&_ul]:space-y-2 [&_ul]:pl-1">
                  {section.content}
                </div>
              </section>
            ))}
          </div>

          <p className="mt-8 text-xs text-[#999999]">
            © {new Date().getFullYear()} Vendbaze. All rights reserved.
          </p>
        </article>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#EEEEEE]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-sm text-[#777777] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} Vendbaze. All rights reserved.</p>

          <div className="flex flex-wrap gap-6">
            <Link
              href="/privacy-policy"
              className="transition hover:text-[#F26A21]"
            >
              Privacy Policy
            </Link>

            <Link
              href="/terms-of-service"
              className="font-medium text-[#F26A21]"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}