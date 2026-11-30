export type SupportFaq = {
  id: string;
  category: string;
  question: string;
  answer: string;
};

export type SupportArticleSection = {
  heading: string;
  paragraphs?: string[];
  steps?: string[];
  note?: string;
};

export type SupportArticle = {
  id: string;
  title: string;
  summary: string;
  readMinutes: number;
  category: string;
  sections: SupportArticleSection[];
};

export const supportFaqs: SupportFaq[] = [
  { id: "faq-start-1", category: "Getting started", question: "What is Vendbaze?", answer: "Vendbaze is a commerce platform that helps you set up an online storefront, showcase products, manage orders, and share your store with customers without building a website from scratch." },
  { id: "faq-start-2", category: "Getting started", question: "How do I create my store?", answer: "Complete your account setup, create or select a store, add your products, customize the storefront in My Store, preview your changes, and publish when you're ready." },
  { id: "faq-start-3", category: "Getting started", question: "Is my storefront live as soon as I sign up?", answer: "No. Your storefront is not public until it has been set up and published. You can work on your store and preview it before publishing." },
  { id: "faq-start-4", category: "Getting started", question: "Can I manage more than one store?", answer: "Store limits depend on your subscription plan. Use the store switcher in your dashboard to select a store you have access to." },
  { id: "faq-product-1", category: "Products", question: "How do I add a product?", answer: "Open Products, choose Add product, enter the product name, description and price, add images, configure inventory or variants where needed, then save." },
  { id: "faq-product-2", category: "Products", question: "Can I add sizes, colours, or other variants?", answer: "Yes, product variants can be used for options such as size or colour where available. Configure the options and their corresponding stock or SKU information in the product editor." },
  { id: "faq-product-3", category: "Products", question: "How is stock displayed?", answer: "Products with available inventory can be purchased through your storefront flow. When inventory reaches zero, the product is shown as out of stock." },
  { id: "faq-product-4", category: "Products", question: "Can I edit a product after publishing?", answer: "Yes. Open Products, select the item you want to change, edit its details, and save. Review the live storefront after saving to confirm the changes." },
  { id: "faq-order-1", category: "Orders", question: "How do customers place orders?", answer: "Customers browse your storefront, select products, and use the WhatsApp checkout flow to send order details to you. You and the customer then coordinate order confirmation and payment." },
  { id: "faq-order-2", category: "Orders", question: "Where can I find incoming orders?", answer: "Open Orders from the dashboard sidebar. Use the order list to review order details and manage the order according to your fulfillment process." },
  { id: "faq-order-3", category: "Orders", question: "Does Vendbaze collect payments for WhatsApp checkout orders?", answer: "The WhatsApp checkout flow sends order information to your WhatsApp conversation. Payment arrangements and collection are handled by you using the payment options you offer to your customer." },
  { id: "faq-design-1", category: "Store design", question: "How do I change my storefront design?", answer: "Open My Store to access the storefront workspace. From there, use the available theme, branding, page, and section controls to make changes and preview your storefront." },
  { id: "faq-design-2", category: "Store design", question: "Can I preview changes before publishing?", answer: "Yes. Preview your storefront in the My Store workspace before publishing your changes. Check both desktop and mobile layouts where preview controls are available." },
  { id: "faq-domain-1", category: "Domains", question: "Can I connect a custom domain?", answer: "Custom domains are available on eligible subscription plans. Open Settings and Domains to review the domain setup flow and follow the DNS instructions provided there." },
  { id: "faq-domain-2", category: "Domains", question: "Why is my custom domain not loading yet?", answer: "DNS updates can take time to propagate. Confirm the records match the instructions shown in Vendbaze, remove conflicting records if your domain provider allows it, and check the domain status again." },
  { id: "faq-analytics-1", category: "Analytics", question: "Where can I view store traffic?", answer: "Open Analytics in your dashboard to review the traffic metrics available on your plan, including visitors, page views, sessions, traffic sources, and geographic information where available." },
  { id: "faq-billing-1", category: "Billing", question: "How do I upgrade my plan?", answer: "Open Settings and the subscription or billing area to review available plans and choose the upgrade option. The checkout flow will show the applicable amount before you confirm." },
  { id: "faq-billing-2", category: "Billing", question: "What happens if my subscription renewal fails?", answer: "If a renewal is unsuccessful, check your subscription status and payment method, then retry the payment or contact support. Plan-dependent access may be affected after the applicable grace period." },
  { id: "faq-account-1", category: "Account", question: "How can I update my account details?", answer: "Open Settings in your dashboard and use the available account or general settings fields to update the information you can edit." },
  { id: "faq-vendtag-1", category: "VendTag", question: "What is VendTag?", answer: "VendTag is a physical NFC tag that can help customers quickly reach a destination you configure, such as your storefront, a product, your WhatsApp, or a social profile. Availability and setup depend on the current VendTag flow." },
  { id: "faq-support-1", category: "Support", question: "How do I contact the Vendbaze support team?", answer: "Use the New ticket button on this page. Choose a category, explain the issue, and attach screenshots or files if they help us understand what happened. You can follow up in the ticket conversation." },
  { id: "faq-support-2", category: "Support", question: "What should I include in a support ticket?", answer: "Include what you were trying to do, what happened instead, any error text, and the steps that reproduce the issue. Screenshots are helpful, but avoid attaching passwords, private keys, or payment details." },
];

export const supportArticles: SupportArticle[] = [
  {
    id: "getting-started", title: "Getting started with Vendbaze", summary: "Set up your account and get familiar with the dashboard before launching your storefront.", readMinutes: 5, category: "Getting started",
    sections: [
      { heading: "Welcome to your dashboard", paragraphs: ["Your dashboard is the workspace for managing your store, products, orders, design, analytics, and account settings. The sidebar groups the tools you use to run your business.", "Start by selecting the store you want to work on from the store switcher. If you have multiple stores, make sure you are editing the correct one before changing products or storefront settings."] },
      { heading: "Prepare your store", paragraphs: ["A store is easier to launch when its basic information and catalog are ready first."], steps: ["Confirm your store name and general details in Settings.", "Add your first products with clear names, descriptions, prices, and photos.", "Review stock quantities and any product variants you offer.", "Open My Store to configure your storefront design and pages.", "Preview the storefront on available device sizes.", "Publish when you are satisfied with the storefront and product information."] },
      { heading: "Before sharing your store", paragraphs: ["Open your published storefront and check that products, prices, images, and links are correct. Place a test order through the customer flow if possible, and make sure the WhatsApp checkout opens the intended conversation."] , note: "Keep product photos, prices, inventory, and order-handling information up to date after launch."},
    ],
  },
  {
    id: "publishing-store", title: "Setting up and publishing your store", summary: "Prepare your storefront, preview your changes, and publish it when it is ready for customers.", readMinutes: 5, category: "Store setup",
    sections: [
      { heading: "Before publishing", paragraphs: ["Publishing makes your storefront available to visitors. Before publishing, make sure the store has enough information for a customer to understand what you sell and how to place an order."], steps: ["Add and review your product catalog.", "Confirm the store name and relevant store information.", "Open My Store and customize the storefront using available design controls.", "Review the home page and any other pages you have configured.", "Preview the storefront and verify it is readable on mobile and desktop."] },
      { heading: "Publish your storefront", paragraphs: ["When your preview looks right, use the publish action in the My Store workspace. Follow any prompts shown by the dashboard and wait for the publish confirmation before sharing the store URL."] },
      { heading: "After publishing", paragraphs: ["Visit the public storefront in a new browser tab. Confirm the latest design and product changes are visible, test important links, and check the WhatsApp order flow. If a change is not visible, refresh the storefront and verify that the publish action completed successfully."], note: "Publishing is separate from editing a draft. Make sure you publish the changes you want customers to see." },
    ],
  },
  {
    id: "add-product", title: "Adding your first product", summary: "Create a product listing with useful information, photos, price, and inventory.", readMinutes: 4, category: "Products",
    sections: [
      { heading: "Open the product editor", paragraphs: ["Select Products from the dashboard sidebar. Use the Add product action to open the product form."] },
      { heading: "Fill in product details", steps: ["Enter a product name that customers can easily understand.", "Write a concise description that explains the product and its key details.", "Set the price and currency supported by your store.", "Upload clear product images. Use well-lit photos that show the product accurately.", "Add SKU or inventory details if you use them to track stock.", "Review the listing and save it."] },
      { heading: "Review it on your storefront", paragraphs: ["Open your storefront and check the new listing. Confirm the product title, price, image, description, and availability display correctly. Edit the product if you spot missing or incorrect information."] , note: "Use original, accurate product photos and descriptions. Avoid adding details that are not true of the item."},
    ],
  },
  {
    id: "variants-inventory", title: "Managing product variants and inventory", summary: "Keep options, SKUs, and stock quantities accurate as your products sell.", readMinutes: 5, category: "Products",
    sections: [
      { heading: "Use variants for options", paragraphs: ["Variants represent product options customers can choose, such as size, colour, or another attribute. Create options only when you have distinct choices to track."] , steps: ["Open the product you want to manage.", "Add the option names and their values, such as Size with Small, Medium, and Large.", "Review the generated variants and enter any SKU or stock details supported by the form.", "Save your changes and verify the choices appear on the storefront."] },
      { heading: "Update inventory", paragraphs: ["Review inventory whenever stock arrives, is reserved, or is sold through another channel. Keep the quantity in Vendbaze aligned with your actual stock to avoid accepting orders for unavailable items."] , steps: ["Open the product or variant in the product editor.", "Update the available quantity to reflect your current stock.", "Save and check the product availability display."] },
      { heading: "When stock reaches zero", paragraphs: ["A product or variant with no available stock should be treated as unavailable. Replenish inventory and update the stock count when the item becomes available again."] , note: "If you sell through multiple channels, maintain one consistent stock-counting routine to reduce overselling."},
    ],
  },
  {
    id: "manage-orders", title: "Managing orders", summary: "Review incoming orders and keep your order information and fulfillment organized.", readMinutes: 4, category: "Orders",
    sections: [
      { heading: "Review incoming orders", paragraphs: ["Open Orders from your dashboard. Review the order list and open an order to inspect the customer details, products, quantities, notes, and delivery information available."] },
      { heading: "Confirm order details", steps: ["Check the customer's requested products and quantities.", "Confirm product availability and the order details with the customer.", "Clarify delivery arrangements and any additional customer notes.", "Confirm payment arrangements using the methods you offer.", "Update the order status in Vendbaze as your order progresses, where status controls are available."] },
      { heading: "Keep your records accurate", paragraphs: ["Use order notes where available to record relevant fulfillment details. Update status promptly so your dashboard reflects the current state of each order. For questions about a particular order, include its order reference when contacting support."] , note: "WhatsApp checkout sends order details to your WhatsApp conversation. You and the customer coordinate confirmation, payment, and fulfillment."},
    ],
  },
  {
    id: "whatsapp-checkout", title: "How WhatsApp checkout works", summary: "Understand the WhatsApp order flow and what to do after a customer sends their order.", readMinutes: 3, category: "Orders",
    sections: [
      { heading: "Customer checkout", paragraphs: ["Vendbaze storefront checkout uses WhatsApp to send the customer's order details to the merchant. The customer selects products, continues through the checkout flow, and opens a WhatsApp message containing order information."] },
      { heading: "Handle the order in WhatsApp", steps: ["Read the customer's message and confirm the requested items and quantities.", "Check that the products are available.", "Confirm the total, delivery options, and payment arrangement with the customer.", "Collect payment using your own offered payment method, where applicable.", "Arrange delivery or collection and keep the customer informed."] },
      { heading: "Use your dashboard", paragraphs: ["Use the Orders area to review and manage order records available in your dashboard. Keep product inventory and order status up to date after you confirm the order."] , note: "Vendbaze's WhatsApp checkout is not a payment processor for these customer orders. Payment collection is arranged directly between you and your customer."},
    ],
  },
  {
    id: "customize-store", title: "Customizing your storefront", summary: "Use My Store to personalize the appearance and structure of your storefront.", readMinutes: 6, category: "Store design",
    sections: [
      { heading: "Open My Store", paragraphs: ["Select My Store in your dashboard to open the storefront workspace. The workspace includes the design controls and preview for your storefront."] },
      { heading: "Customize your brand", steps: ["Choose from the themes available to your plan.", "Set your brand colors using the branding controls.", "Select a font from the available font options.", "Review page structure and available sections.", "Add, remove, or rearrange sections where those controls are available."] },
      { heading: "Review the storefront", paragraphs: ["Use the preview controls to review your design on different device sizes. Look for readable text, well-cropped product images, consistent spacing, and clear calls to action. When you're ready, publish your changes."] , note: "The theme, page, and section options available in the workspace may depend on your plan and the current product release."},
    ],
  },
  {
    id: "custom-domain", title: "Connecting a custom domain", summary: "Set up a domain for your storefront and troubleshoot DNS verification delays.", readMinutes: 6, category: "Domains",
    sections: [
      { heading: "Check plan eligibility", paragraphs: ["Custom domain support is available on eligible Vendbaze plans. Review your subscription and the domain settings page to confirm access before making DNS changes."] },
      { heading: "Add your domain", steps: ["Open Settings and select Domains.", "Start the domain connection flow and enter the domain you want to connect.", "Review the DNS records Vendbaze provides for your domain.", "Open your domain registrar's DNS management page.", "Add or update the records exactly as instructed. Avoid deleting unrelated records unless you know they are no longer needed."] },
      { heading: "Verify and troubleshoot", paragraphs: ["Return to Vendbaze and use the verification or refresh action available in the domain flow. DNS changes may take time to propagate. If verification does not complete, compare the records in your registrar with the instructions shown in Vendbaze and check for conflicting records."] , note: "Do not share registrar passwords or private account credentials in a support ticket. Screenshots of DNS records are generally enough for troubleshooting."},
    ],
  },
  {
    id: "analytics", title: "Understanding your store analytics", summary: "Use analytics to understand storefront traffic and identify patterns over time.", readMinutes: 4, category: "Analytics",
    sections: [
      { heading: "Open Analytics", paragraphs: ["Select Analytics from the dashboard. Choose an available reporting period to review the traffic metrics for that range."] },
      { heading: "Understand common metrics", paragraphs: ["Visitors represent people or browser identities measured by the storefront tracker. Sessions group visits within a session window. Page views count page visits tracked by the storefront. Traffic source information helps you understand where visitors came from when source data is available."] },
      { heading: "Use analytics to make decisions", steps: ["Compare periods to see whether traffic is increasing or decreasing.", "Review traffic sources and geographic information when available.", "Look for pages or products that attract interest.", "Share your storefront and track changes in traffic over time.", "Use analytics alongside your order records; traffic alone does not mean a visitor placed an order."] , note: "Metrics can be affected by browser privacy settings, blocked tracking, and visitors who do not allow measurement."},
    ],
  },
  {
    id: "subscription", title: "Managing your subscription and billing", summary: "Review your plan, understand plan features, and manage renewal or upgrade questions.", readMinutes: 5, category: "Billing",
    sections: [
      { heading: "Review your current plan", paragraphs: ["Open the subscription or billing area under Settings. Review your current plan, billing period, and the features included in your subscription."] },
      { heading: "Upgrade or change billing", steps: ["Compare the available plans and their limits.", "Choose the plan and billing period that suit your business.", "Review the price and terms displayed in the checkout flow.", "Complete the payment flow and return to the dashboard.", "Confirm that your subscription status reflects the change."] },
      { heading: "Renewal or payment problems", paragraphs: ["If renewal fails, check your subscription status and payment method, then retry using the available billing flow. If the payment appears successful but your plan has not updated, create a support ticket and include the payment reference and approximate time. Do not attach card details or security codes."] , note: "Plan limits and features can change. The plan details shown in your dashboard are the source to use when making a subscription decision."},
    ],
  },
  {
    id: "vendtag", title: "Getting started with VendTag", summary: "Request and set up your VendTag to direct customers to your online destination.", readMinutes: 4, category: "VendTag",
    sections: [
      { heading: "What VendTag does", paragraphs: ["VendTag is a physical NFC tag that can be configured to help customers reach a destination, such as your storefront, a product, WhatsApp, or a social destination supported by the setup flow."] },
      { heading: "Request your tag", steps: ["Open My VendTag from the dashboard when the feature is available to your account.", "Complete the request form with the requested tag details.", "Submit the request and review its status in the VendTag area.", "Follow the instructions shown when the tag is ready for activation."] },
      { heading: "Choose and verify a destination", paragraphs: ["Select the destination options supported by the activation flow. Verify the destination on your phone before sharing the tag with customers. If the destination is incorrect or the tag is not responding, open a support ticket with the tag reference and a description of the issue."] , note: "Use only destinations offered by the current VendTag setup. Custom destination support may not be available for every account or release."},
    ],
  },
  {
    id: "troubleshooting", title: "Troubleshooting common store issues", summary: "Check common causes of storefront, product, publishing, and dashboard problems.", readMinutes: 5, category: "Troubleshooting",
    sections: [
      { heading: "Storefront does not load", steps: ["Confirm that the store has been published.", "Open the storefront URL carefully and check for typing errors.", "Try refreshing or opening the storefront in a private browser window.", "If using a custom domain, check its status and DNS records in Settings."] },
      { heading: "Product changes are not visible", steps: ["Open Products and confirm that the product changes were saved.", "Open My Store and check whether storefront changes require publishing.", "Publish any saved storefront changes that are still drafts.", "Refresh the public storefront or check it in a private window."] },
      { heading: "Images or pages appear incorrectly", paragraphs: ["Check that image uploads completed, use supported image formats, and try uploading a smaller image if the upload fails. Review the storefront preview and verify the page or section settings."] },
      { heading: "Contact support", paragraphs: ["If the problem persists, create a ticket. Include the page or product affected, what you expected to happen, what actually happened, any error message, and the steps you followed. A screenshot or short screen recording can help. Do not include passwords, secret tokens, or payment card information."] },
    ],
  },
];
