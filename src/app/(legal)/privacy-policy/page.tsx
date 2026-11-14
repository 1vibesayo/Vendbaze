
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ActiveTableOfContents from "./ActiveTableOfContents";

export const metadata: Metadata = {
  title: "Vendbaze - Privacy Policy",
  description:
    "Learn how Vendbaze collects, uses, stores, and protects your personal information when you use our platform.",
};

const sections = [
  {
    id: "introduction",
    title: "1. Introduction",
    content: (
      <>
        <p>
          Welcome to Vendbaze. We value your privacy and are committed to
          protecting your personal information.
        </p>
        <p>
          This Privacy Policy explains how Vendbaze ("we", "our", or "us")
          collects, uses, processes, stores, and protects personal information
          when you visit our website, create an account, operate an online
          store, or interact with a store powered by Vendbaze.
        </p>
        <p>
          By using Vendbaze, you acknowledge that you have read this Privacy
          Policy. Where consent is required by applicable law, we will request
          it separately.
        </p>
      </>
    ),
  },
  {
    id: "information-we-collect",
    title: "2. Information We Collect",
    content: (
      <>
        <p>
          The information we collect depends on how you interact with Vendbaze.
        </p>

        <h3>2.1 Information from merchants</h3>
        <p>When you register and use Vendbaze as a merchant, we may collect:</p>
        <ul>
          <li>Full name and business name.</li>
          <li>Email address and phone number.</li>
          <li>Account authentication and verification information.</li>
          <li>Store name, store URL, and business details.</li>
          <li>Product information, descriptions, images, and uploaded files.</li>
          <li>Order, sales, and transaction records.</li>
          <li>Subscription and billing information.</li>
          <li>Store settings, preferences, and configuration details.</li>
          <li>Affiliate referral and payout information, where applicable.</li>
        </ul>

        <h3>2.2 Information from customers</h3>
        <p>
          When customers purchase products from a Vendbaze-powered store, we
          may process:
        </p>
        <ul>
          <li>Customer name.</li>
          <li>Email address and phone number.</li>
          <li>Billing and delivery information, where applicable.</li>
          <li>Products purchased and order details.</li>
          <li>Payment references and transaction status.</li>
          <li>Information required to deliver digital products.</li>
        </ul>

        <h3>2.3 Technical information</h3>
        <p>
          We may automatically collect certain technical information, including:
        </p>
        <ul>
          <li>IP address and approximate location.</li>
          <li>Browser type and operating system.</li>
          <li>Device information.</li>
          <li>Pages visited and interactions with our platform.</li>
          <li>Cookies, session identifiers, and similar technologies.</li>
        </ul>
      </>
    ),
  },
  {
    id: "how-we-use-information",
    title: "3. How We Use Your Information",
    content: (
      <>
        <p>
          We use personal information for legitimate business purposes,
          including:
        </p>
        <ul>
          <li>Creating and managing merchant accounts.</li>
          <li>Verifying email addresses and securing accounts.</li>
          <li>Providing storefront creation and management services.</li>
          <li>Processing and managing customer orders.</li>
          <li>Facilitating payments through supported payment providers.</li>
          <li>Delivering digital products and purchase-related information.</li>
          <li>Managing subscriptions and platform access.</li>
          <li>Providing customer support and resolving disputes.</li>
          <li>Monitoring platform performance and improving our services.</li>
          <li>Detecting fraud, abuse, and unauthorised activities.</li>
          <li>Managing affiliate referrals and eligible payouts.</li>
          <li>Sending important service updates and notifications.</li>
          <li>Complying with applicable legal and regulatory obligations.</li>
        </ul>
      </>
    ),
  },
  {
    id: "legal-basis",
    title: "4. Legal Basis for Processing",
    content: (
      <>
        <p>
          We process personal information only where we have a valid legal
          basis under applicable data protection laws.
        </p>
        <p>Depending on the circumstances, these bases may include:</p>
        <ul>
          <li>
            <strong>Contractual necessity:</strong> To provide the services
            requested when you use Vendbaze.
          </li>
          <li>
            <strong>Consent:</strong> Where you have explicitly agreed to a
            particular use of your information.
          </li>
          <li>
            <strong>Legitimate interests:</strong> To maintain platform
            security, prevent abuse, and improve our services, where permitted
            by law.
          </li>
          <li>
            <strong>Legal obligations:</strong> To comply with applicable laws,
            regulations, and lawful requests.
          </li>
        </ul>
        <p>
          Where we rely on consent, you may withdraw it at any time. Withdrawal
          does not affect processing that was lawful before the withdrawal.
        </p>
      </>
    ),
  },
  {
    id: "payments",
    title: "5. Payments and Financial Information",
    content: (
      <>
        <p>
          Vendbaze integrates with third-party payment providers, including
          Paystack, to facilitate payments and transactions.
        </p>
        <p>
          When a customer makes a payment through a Vendbaze-powered store,
          relevant transaction information may be shared with the payment
          provider to complete, process, and verify the transaction.
        </p>
        <p>
          Depending on the transaction, payment information may also be
          processed to facilitate payment splitting and the settlement of
          merchant proceeds to designated payment destinations.
        </p>
        <p>
          Payment providers process sensitive payment credentials, such as
          card details, under their own privacy and security policies.
          Vendbaze does not intend to store customers' complete payment card
          numbers or card security codes.
        </p>
        <p>
          Vendbaze may receive payment references, transaction status,
          amounts, merchant settlement information, and other details
          necessary to manage orders and payments.
        </p>
        <p>
          For further information about payment data processing, please review
          the privacy policy of the payment provider involved.
        </p>
      </>
    ),
  },
  {
    id: "merchant-customer-data",
    title: "6. Merchant Stores and Customer Information",
    content: (
      <>
        <p>
          Vendbaze allows merchants to create and operate online stores.
          Merchants may collect personal information from their customers
          through their storefronts.
        </p>
        <p>
          Merchants are responsible for determining how they use customer
          information for their own business activities and for providing
          appropriate privacy information to their customers.
        </p>
        <p>
          Vendbaze processes customer information on behalf of merchants where
          necessary to provide services such as order management, storefront
          functionality, payment facilitation, and digital product delivery.
        </p>
        <p>
          If you purchase from a store powered by Vendbaze, you should also
          review that merchant's privacy policy or contact the merchant
          directly regarding their handling of your personal information.
        </p>
      </>
    ),
  },
  {
    id: "digital-products",
    title: "7. Digital Products and File Delivery",
    content: (
      <>
        <p>
          Vendbaze allows merchants to upload and sell digital products,
          including documents, ebooks, audio, video, and other supported
          digital files.
        </p>
        <p>
          Uploaded files may be stored and processed through our infrastructure
          and third-party storage providers to make them available to eligible
          customers after a purchase.
        </p>
        <p>
          We may process customer email addresses, order references, purchase
          information, and download activity where necessary to provide
          digital product access and manage purchases.
        </p>
        <p>
          Merchants are responsible for ensuring that digital files they
          upload do not unlawfully contain or disclose another person's
          personal information.
        </p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "8. How We Share Information",
    content: (
      <>
        <p>
          We do not sell your personal information. We may share information
          with trusted third parties where necessary to operate Vendbaze.
        </p>
        <p>These parties may include:</p>
        <ul>
          <li>
            <strong>Supabase:</strong> For database infrastructure,
            authentication, and storage services.
          </li>
          <li>
            <strong>Paystack:</strong> For payment processing, transaction
            verification, and settlement-related services.
          </li>
          <li>
            <strong>Cloudflare:</strong> For hosting, content delivery, and
            platform infrastructure.
          </li>
          <li>
            <strong>Analytics and marketing providers:</strong> Where enabled,
            to understand platform usage and measure marketing performance.
          </li>
          <li>
            <strong>Professional advisers:</strong> Where reasonably necessary
            for legal, accounting, or business purposes.
          </li>
          <li>
            <strong>Government and regulatory authorities:</strong> Where
            disclosure is required by law or a valid legal process.
          </li>
        </ul>
        <p>
          Third-party service providers may process information in accordance
          with their applicable obligations and the services they provide to
          us.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "9. Cookies and Similar Technologies",
    content: (
      <>
        <p>
          Vendbaze may use cookies and similar technologies to support
          essential platform functionality.
        </p>
        <p>These technologies may be used to:</p>
        <ul>
          <li>Maintain secure login sessions.</li>
          <li>Remember user preferences.</li>
          <li>Improve website functionality and performance.</li>
          <li>Understand how visitors interact with the platform.</li>
          <li>Measure marketing campaigns where applicable.</li>
        </ul>
        <p>
          You can manage cookies through your browser settings. Disabling
          certain cookies may affect the functionality of some platform
          features.
        </p>
        <p>
          Where required by law, we will obtain consent before using
          non-essential cookies or tracking technologies.
        </p>
      </>
    ),
  },
  {
    id: "vendtag",
    title: "10. VendTag and Redirect Information",
    content: (
      <>
        <p>
          Vendbaze may provide merchants with VendTag, an NFC-enabled feature
          that allows a physical NFC tag to direct visitors to a merchant's
          chosen online destination.
        </p>
        <p>
          When a visitor interacts with a VendTag, their device may connect
          to the configured destination through a redirect service.
        </p>
        <p>
          Depending on the technical implementation and destination, limited
          technical information such as IP address, browser information, and
          device information may be processed.
        </p>
        <p>
          Merchants are responsible for ensuring that their configured
          destinations and any information collected through those
          destinations comply with applicable privacy requirements.
        </p>
      </>
    ),
  },
  {
    id: "affiliate",
    title: "11. Affiliate Programme and Payout Information",
    content: (
      <>
        <p>
          Vendbaze may operate an affiliate programme that allows participants
          to earn commissions from eligible merchant referrals.
        </p>
        <p>
          If you participate in the programme, we may collect and process:
        </p>
        <ul>
          <li>Your name and contact information.</li>
          <li>Referral links and referral activity.</li>
          <li>Commission and earnings records.</li>
          <li>Bank name and bank account number.</li>
          <li>Verified account name and payout information.</li>
        </ul>
        <p>
          This information is used to track referrals, calculate eligible
          earnings, verify payout destinations, prevent fraudulent activity,
          and process withdrawals.
        </p>
        <p>
          Banking information may be shared with relevant financial service
          providers where necessary to verify account details or facilitate
          payments.
        </p>
      </>
    ),
  },
  {
    id: "data-security",
    title: "12. Data Security",
    content: (
      <>
        <p>
          We implement reasonable technical and organisational measures
          designed to protect personal information against unauthorised
          access, disclosure, alteration, loss, or destruction.
        </p>
        <p>These measures may include:</p>
        <ul>
          <li>Secure authentication and account access controls.</li>
          <li>Encrypted communication through HTTPS.</li>
          <li>Access restrictions and permission controls.</li>
          <li>Infrastructure and security monitoring.</li>
          <li>Use of reputable third-party infrastructure providers.</li>
        </ul>
        <p>
          However, no online service or method of electronic storage can be
          guaranteed to be completely secure. We cannot guarantee absolute
          security of information transmitted or stored through the internet.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "13. Data Retention and Account Deletion",
    content: (
      <>
        <p>
          We retain personal information only for as long as reasonably
          necessary to fulfil the purposes for which it was collected,
          provide our services, resolve disputes, and meet applicable legal
          obligations.
        </p>
        <p>
          Retention periods may vary depending on the type of information,
          the nature of the service, and applicable legal requirements.
        </p>
        <p>
          If a merchant cancels a subscription or stops using Vendbaze,
          certain account and store information may remain stored to support
          account administration, restore access where applicable, resolve
          disputes, or comply with legal obligations.
        </p>
        <p>
          Requests to delete personal information may be submitted through
          our privacy contact email. We will assess and respond to requests
          in accordance with applicable data protection laws.
        </p>
        <p>
          Where information is no longer required, we will take reasonable
          steps to delete, anonymise, or securely dispose of it, subject to
          applicable legal and operational requirements.
        </p>
      </>
    ),
  },
  {
    id: "international-transfers",
    title: "14. International Data Transfers",
    content: (
      <>
        <p>
          Some of our infrastructure and service providers may process or
          store personal information outside Nigeria.
        </p>
        <p>
          Where personal information is transferred internationally, we will
          take appropriate steps to ensure that the transfer is conducted in
          accordance with applicable data protection laws and that suitable
          safeguards are in place.
        </p>
      </>
    ),
  },
  {
    id: "your-rights",
    title: "15. Your Privacy Rights",
    content: (
      <>
        <p>
          Subject to applicable laws, you may have the following rights
          regarding your personal information:
        </p>
        <ul>
          <li>
            <strong>Right to be informed:</strong> To understand how your
            information is collected and used.
          </li>
          <li>
            <strong>Right of access:</strong> To request access to your
            personal information.
          </li>
          <li>
            <strong>Right to rectification:</strong> To request correction of
            inaccurate or incomplete information.
          </li>
          <li>
            <strong>Right to erasure:</strong> To request deletion of your
            personal information where applicable.
          </li>
          <li>
            <strong>Right to restrict processing:</strong> To request that
            certain processing activities be restricted.
          </li>
          <li>
            <strong>Right to object:</strong> To object to certain types of
            personal information processing.
          </li>
          <li>
            <strong>Right to withdraw consent:</strong> Where processing is
            based on consent, to withdraw that consent.
          </li>
          <li>
            <strong>Right to data portability:</strong> To request your
            information in a structured, commonly used format where
            applicable.
          </li>
          <li>
            <strong>Right to complain:</strong> To lodge a complaint with the
            relevant data protection authority.
          </li>
        </ul>
        <p>
          To exercise these rights, contact us using the details provided in
          the Contact Us section.
        </p>
        <p>
          We may need to verify your identity before processing certain
          requests. Some requests may be subject to lawful exceptions.
        </p>
      </>
    ),
  },
  {
    id: "third-party-links",
    title: "16. Third-Party Websites and Services",
    content: (
      <>
        <p>
          Vendbaze may contain links to external websites, applications, or
          services that are not operated by us.
        </p>
        <p>
          We are not responsible for the privacy practices, content, or
          security of third-party websites. We encourage you to review their
          privacy policies before sharing personal information with them.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "17. Children's Privacy",
    content: (
      <>
        <p>
          Vendbaze is intended for business owners and other users who are
          legally capable of entering into agreements under applicable law.
        </p>
        <p>
          We do not knowingly collect personal information directly from
          children in violation of applicable data protection laws.
        </p>
        <p>
          If you believe that a child has provided personal information to us
          unlawfully, please contact us so that we can investigate and take
          appropriate action.
        </p>
      </>
    ),
  },
  {
    id: "data-breaches",
    title: "18. Personal Data Breaches",
    content: (
      <>
        <p>
          We maintain procedures intended to identify, investigate, and
          respond to personal data breaches.
        </p>
        <p>
          Where a personal data breach occurs, we will take appropriate steps
          to contain and address it and notify the relevant data protection
          authority and affected individuals where required by applicable
          law.
        </p>
      </>
    ),
  },
  {
    id: "policy-changes",
    title: "19. Changes to This Privacy Policy",
    content: (
      <>
        <p>
          We may update this Privacy Policy from time to time to reflect
          changes in our services, business operations, technology, or
          applicable laws.
        </p>
        <p>
          When we make changes, we will update the effective date displayed
          on this page. Where required, we will provide additional notice of
          significant changes.
        </p>
        <p>We encourage you to review this page periodically.</p>
      </>
    ),
  },
  {
    id: "contact",
    title: "20. Contact Us",
    content: (
      <>
        <p>
          If you have questions about this Privacy Policy, how we process
          personal information, or wish to exercise your privacy rights,
          please contact us:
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

        <p className="mt-5">
          If you are not satisfied with how we handle your request, you may
          also lodge a complaint with the Nigeria Data Protection Commission
          (NDPC).
        </p>

        <a
          href="https://ndpc.gov.ng/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#F26A21] hover:underline"
        >
          Visit the Nigeria Data Protection Commission
        </a>
      </>
    ),
  },
];

export default function PrivacyPolicyPage() {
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
            Privacy Policy
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-7 text-[#666666]">
            Your privacy matters to us. Learn how Vendbaze collects, uses,
            and protects your personal information.
          </p>

          <p className="mt-6 text-sm text-[#888888]">
            Effective date: November 12, 2026
          </p>
        </div>
      </section>

      {/* Policy content */}
      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[240px_minmax(0,760px)] lg:gap-20 lg:py-20">
        {/* Active table of contents */}
        <ActiveTableOfContents sections={sections} />

        {/* Main policy */}
        <article className="min-w-0">
          <p className="mb-10 text-sm leading-7 text-[#555555]">
            Please read this Privacy Policy carefully to understand our
            practices regarding your personal information and how we handle
            it when you use our platform.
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
              className="font-medium text-[#F26A21]"
            >
              Privacy Policy
            </Link>

            <Link
              href="/terms-of-service"
              className="transition hover:text-[#F26A21]"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
