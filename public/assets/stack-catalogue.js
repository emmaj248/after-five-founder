// Plans and prices for the Software Stack calculator (/tools/software-stack).
//
// Every price is the vendor's own published US price in US dollars, before tax, read from the page
// in `src` on the date in `checked`. Use the REGULAR price, never a new-customer discount.
// A price older than 90 days stops being used until it's checked again (see stack-engine.js).
//
// Product: unit   "seat"     price × people
//                 "channel"  price × social channels
//                 "location" price × locations
//                 "flat"     one price covering `users` people, then `extra` for each one after that
//          rival  products that do the same job share a word, so we can point out a cheaper one
//          usage  the price also depends on list size or volume, so a bill can't be compared by plan
//          step   seats are sold in blocks of this many, above the plan's `min`
//          covers jobs this product already does, so a separate tool may not be needed
// Plan:    m      price a month when you pay monthly
//          y      price a month on a yearly plan (paid up front, or monthly with a year's commitment)
//          save   the vendor only says roughly how much yearly billing saves (0.16 = about 16%)
//          min/max seats, note (a limit worth knowing; a plan with one is never ticked for people)
//          adds   what this plan has that the one before it doesn't, from the vendor's own page
//          small  jobs this plan leaves out of the product's `covers`
// Leave out any price the vendor's page doesn't show. Plans are listed cheapest first, and each
// one should include everything in the plan before it.

export const GROUPS = ["Accounting & invoicing", "Payments & point of sale", "Payroll & HR", "Email & newsletters", "Social media & scheduling", "Design & content", "Website & hosting", "Phone", "Chat & video calls", "Files & documents", "E-signatures", "Projects & tasks", "Bookings & calendar", "Jobs & field service", "Customers & sales (CRM)", "AI assistants", "Automation", "Other"];

const D = "2026-12-22";

export const PRODUCTS = [
  // Accounting
  { id: "quickbooks", name: "QuickBooks Online", group: "Accounting & invoicing", unit: "flat", rival: "accounting", src: "https://quickbooks.intuit.com/pricing/", checked: D, plans: [
    { name: "Free", m: 0, users: 1 }, { name: "Simple Start", m: 38, users: 1, adds: "card and bank payments, bill pay and general business reports" }, { name: "Essentials", m: 85, users: 3, adds: "employee time on invoices, bulk invoices and more detailed reports" }, { name: "Plus", m: 140, users: 5, adds: "inventory, project profitability, budgets, classes and locations" }, { name: "Advanced", m: 340, users: 25, adds: "custom user roles, workflow automation, Excel data sync and priority support" }] },
  { id: "xero", name: "Xero", group: "Accounting & invoicing", unit: "flat", rival: "accounting", src: "https://www.xero.com/us/pricing/", checked: D, plans: [
    { name: "Early", m: 27, note: "Early is limited to 20 invoices and 5 bills." }, { name: "Growing", m: 59, adds: "unlimited invoices and quotes, automated bill entry and budgeting" }, { name: "Established", m: 97, adds: "multiple currencies, project tracking and expense claims" }] },
  { id: "freshbooks", name: "FreshBooks", group: "Accounting & invoicing", unit: "flat", rival: "accounting", src: "https://www.freshbooks.com/pricing", checked: "2026-12-21", plans: [
    { name: "Lite", m: 23, users: 1, extra: 11, note: "Lite is limited to 5 billable clients." }, { name: "Plus", m: 43, users: 1, extra: 11, note: "Plus is limited to 50 billable clients." }, { name: "Premium", m: 70, users: 1, extra: 11 }] },
  { id: "wave", name: "Wave", group: "Accounting & invoicing", unit: "flat", rival: "accounting", src: "https://www.waveapps.com/pricing", checked: D, plans: [
    { name: "Starter", m: 0, y: 0 }, { name: "Pro", m: 19, y: 190 / 12 }] },
  // Payments
  { id: "square", name: "Square", group: "Payments & point of sale", unit: "location", src: "https://squareup.com/us/en/pricing", checked: D, plans: [
    { name: "Free", m: 0 }, { name: "Plus", m: 49, adds: "lower card fees, a loyalty program, email marketing and shift scheduling" }, { name: "Premium", m: 149, adds: "the lowest in-person card fees, 24/7 priority phone support and advanced reporting" }] },
  // Payroll
  { id: "gusto", name: "Gusto", group: "Payroll & HR", unit: "flat", src: "https://gusto.com/product/pricing", checked: D, plans: [
    { name: "Simple", m: 49, users: 0, extra: 6 }, { name: "Plus", m: 80, users: 0, extra: 12 }, { name: "Premium", m: 180, users: 0, extra: 22 }] },
  // Newsletters: priced by contact list size, so there is no one price to compare
  { id: "mailchimp", name: "Mailchimp", group: "Email & newsletters", unit: "flat", usage: true, src: "https://mailchimp.com/pricing/marketing/", checked: D, plans: [
    { name: "Free", m: 0, users: 1, note: "Free is limited to 250 contacts and 500 emails a month." }, { name: "Essentials" }, { name: "Standard" }, { name: "Premium" }] },
  { id: "constant-contact", name: "Constant Contact", group: "Email & newsletters", unit: "flat", usage: true, src: "https://www.constantcontact.com/pricing", checked: D, plans: [
    { name: "Lite" }, { name: "Standard" }, { name: "Premium" }] },
  // Social
  { id: "buffer", name: "Buffer", group: "Social media & scheduling", unit: "channel", src: "https://buffer.com/pricing", checked: D, plans: [
    { name: "Free", m: 0, y: 0, max: 3 }, { name: "Essentials", y: 5 }, { name: "Team", y: 10 }] },
  { id: "hootsuite", name: "Hootsuite", group: "Social media & scheduling", unit: "seat", src: "https://www.hootsuite.com/plans", checked: D, plans: [
    { name: "Essentials", y: 69, note: "Essentials is limited to 5 social accounts." }, { name: "Standard", y: 99, note: "Standard is limited to 10 social accounts." }, { name: "Professional", y: 199 }, { name: "Advanced", y: 399 }] },
  // Design
  { id: "canva", name: "Canva", group: "Design & content", unit: "seat", src: "https://www.canva.com/learn/canva-pro-vs-canva-enterprise/", checked: "2026-12-21", plans: [
    { name: "Free", m: 0, y: 0 }, { name: "Pro", m: 18, y: 12, adds: "premium content, Background Remover, Magic Resize, 5 Brand Kits and social scheduling" }, { name: "Business", m: 25, y: 250 / 12, adds: "up to 100 Brand Kits, approval workflows and 500 GB of storage a person" }] },
  { id: "adobe", name: "Adobe Creative Cloud for teams", group: "Design & content", unit: "seat", src: "https://www.adobe.com/creativecloud/business/teams/plans.html", checked: "2026-12-21", plans: [
    { name: "Single app", y: 37.99, note: "One app only, such as Photoshop." }, { name: "Creative Cloud Pro (all apps)", y: 99.99 }] },
  // Websites
  { id: "shopify", name: "Shopify", group: "Website & hosting", unit: "flat", src: "https://www.shopify.com/pricing", checked: D, plans: [
    { name: "Basic", m: 39, y: 29, users: 1, note: "Check the card processing rates too: they can differ by plan." }, { name: "Grow", m: 105, y: 79, users: 6, note: "Check the card processing rates too: they can differ by plan.", adds: "5 staff accounts and a lower card rate" }, { name: "Advanced", m: 399, y: 299, users: 16, adds: "15 staff accounts, live third-party shipping rates and a lower card rate" }] },
  { id: "squarespace", name: "Squarespace", group: "Website & hosting", unit: "flat", rival: "website", src: "https://www.squarespace.com/pricing", checked: D, plans: [
    { name: "Basic", m: 25, y: 19 }, { name: "Core", m: 39, y: 29, adds: "unlimited contributors and no online store transaction fees" }, { name: "Plus", m: 65, y: 49, adds: "a lower card rate and 50 hours of video hosting" }, { name: "Advanced", m: 139, y: 99, adds: "the lowest card rate and unlimited video hosting" }] },
  { id: "wix", name: "Wix", group: "Website & hosting", unit: "flat", rival: "website", src: "https://www.wix.com/plans", checked: D, plans: [
    { name: "Light", y: 17.77 }, { name: "Core", y: 29.77 }, { name: "Business", y: 39.77 }, { name: "Business Elite", y: 159.77 }] },
  { id: "wordpress", name: "WordPress.com", group: "Website & hosting", unit: "flat", rival: "website", src: "https://wordpress.com/pricing/", checked: D, plans: [
    { name: "Free", m: 0, y: 0 }, { name: "Personal", m: 9, y: 4 }, { name: "Premium", m: 18, y: 8 }, { name: "Business", m: 40, y: 25 }, { name: "Commerce", m: 70, y: 45 }] },
  // Phone
  { id: "quo", name: "Quo (was OpenPhone)", group: "Phone", unit: "seat", src: "https://www.quo.com/pricing", checked: D, plans: [
    { name: "Starter", m: 19, y: 15 }, { name: "Business", m: 33, y: 23, adds: "call transfers, phone menus, group calling and automatic call recording" }, { name: "Scale", m: 47, y: 35, adds: "AI call tags, onboarding support and phone support" }] },
  // Chat and video
  { id: "zoom", name: "Zoom Workplace", group: "Chat & video calls", unit: "seat", job: "video calls", src: "https://www.zoom.com/en/products/collaboration-tools/zoom-workplace-pro-annual", checked: D, plans: [
    { name: "Basic", m: 0, y: 0, max: 1, note: "Basic meetings stop at 40 minutes." }, { name: "Pro", y: 14.16 }, { name: "Business" }] },
  { id: "slack", name: "Slack", group: "Chat & video calls", unit: "seat", src: "https://salesforce.com/slack/pricing", checked: D, plans: [
    { name: "Free", m: 0, y: 0, note: "Free keeps 90 days of messages and allows up to 10 apps." }, { name: "Pro", m: 8.75, save: 0.16, adds: "unlimited message history, unlimited app connections and group meetings" }, { name: "Business+", m: 18, save: 0.16, adds: "more AI features, single sign-on and automatic user management" }] },
  { id: "loom", name: "Loom", group: "Chat & video calls", unit: "seat", src: "https://www.loom.com/pricing", checked: D, plans: [
    { name: "Starter", m: 0, y: 0, note: "Starter is limited to 25 videos of up to 5 minutes each." }, { name: "Business", m: 18, adds: "unlimited videos of any length, in up to 4K" }, { name: "Business + AI", m: 24, adds: "Loom's AI features" }] },
  // Files and documents
  { id: "google-workspace", name: "Google Workspace", group: "Files & documents", unit: "seat", rival: "office", covers: ["video calls", "file storage", "booking pages", "e-signatures", "an AI assistant"], src: "https://workspace.google.com/pricing", checked: "2026-10-27", plans: [
    { name: "Business Starter", y: 7, small: ["file storage", "booking pages", "e-signatures"], note: "Starter has 30 GB of storage a person and no meeting recording." }, { name: "Business Standard", y: 14, adds: "2 TB of storage a person, meeting recording, booking pages and e-signatures" }, { name: "Business Plus", y: 22, adds: "5 TB of storage a person, Vault for keeping and searching records, and stronger security controls" }] },
  { id: "microsoft-365", name: "Microsoft 365 Business", group: "Files & documents", unit: "seat", rival: "office", covers: ["video calls", "file storage", "booking pages", "an AI assistant"], src: "https://www.microsoft.com/en-us/microsoft-365/business/with-teams-plans-and-pricing", checked: D, plans: [
    { name: "Business Basic", m: 8.4, y: 7, note: "Basic has web and phone versions of Word and Excel, not the desktop apps." }, { name: "Business Standard", m: 16.8, y: 14, adds: "desktop versions of Word, Excel, PowerPoint and Outlook, and webinars" }, { name: "Business Premium", m: 26.4, y: 22, adds: "device management and stronger security and data protection" }] },
  { id: "dropbox", name: "Dropbox", group: "Files & documents", unit: "seat", job: "file storage", src: "https://www.dropbox.com/plans", checked: D, plans: [
    { name: "Basic", m: 0, y: 0, max: 1, note: "Basic has 2 GB of storage." }, { name: "Plus", y: 9.99, max: 1 }, { name: "Standard", y: 15 }, { name: "Advanced", y: 24, min: 3 }] },
  { id: "box", name: "Box", group: "Files & documents", unit: "seat", job: "file storage", src: "https://www.box.com/pricing", checked: D, plans: [
    { name: "Business Starter" }, { name: "Business" }, { name: "Business Plus" }, { name: "Enterprise" }] },
  // E-signatures
  { id: "docusign", name: "Docusign eSignature", group: "E-signatures", unit: "seat", job: "e-signatures", rival: "esign", src: "https://ecom.docusign.com/plans-and-pricing/esignature", checked: D, plans: [
    { name: "Personal", y: 11, max: 1, note: "Personal is limited to 5 envelopes a month." }, { name: "Standard", y: 30 }, { name: "Business Pro", y: 45 }] },
  { id: "dropbox-sign", name: "Dropbox Sign", group: "E-signatures", unit: "seat", job: "e-signatures", rival: "esign", src: "https://sign.dropbox.com/products/dropbox-sign/pricing", checked: D, plans: [
    { name: "Essentials", m: 15, y: 10.05, max: 1 }, { name: "Standard", m: 25, y: 17.5, min: 2 }] },
  { id: "acrobat", name: "Adobe Acrobat for teams", group: "E-signatures", unit: "seat", src: "https://www.adobe.com/creativecloud/business/teams/plans.html", checked: "2026-12-21", plans: [
    { name: "Acrobat Express", y: 11.99 }, { name: "Acrobat Pro", y: 23.99 }, { name: "Acrobat Studio", y: 29.99 }] },
  // Projects
  { id: "asana", name: "Asana", group: "Projects & tasks", unit: "seat", rival: "projects", src: "https://asana.com/pricing", checked: D, plans: [
    { name: "Personal", m: 0, y: 0, max: 2 }, { name: "Starter", m: 13.49, y: 10.99, adds: "timeline and Gantt views, dashboards, forms and unlimited automations" }, { name: "Advanced", m: 30.49, y: 24.99, adds: "goals, portfolios, approvals and time tracking" }] },
  { id: "trello", name: "Trello", group: "Projects & tasks", unit: "seat", rival: "projects", src: "https://trello.com/pricing", checked: D, plans: [
    { name: "Free", m: 0, y: 0, max: 10, note: "Free is limited to 10 boards." }, { name: "Standard", m: 6, y: 5, adds: "unlimited boards, custom fields and bigger file uploads" }, { name: "Premium", m: 12.5, y: 10, adds: "calendar, timeline, table and dashboard views, and unlimited automations" }] },
  { id: "monday", name: "monday work management", group: "Projects & tasks", unit: "seat", step: 5, rival: "projects", src: "https://monday.com/pricing", checked: "2026-10-27", plans: [
    { name: "Free", m: 0, y: 0, max: 2 }, { name: "Basic", y: 9, min: 3 }, { name: "Standard", y: 12, min: 3 }, { name: "Pro", y: 19, min: 3 }] },
  { id: "clickup", name: "ClickUp", group: "Projects & tasks", unit: "seat", rival: "projects", src: "https://clickup.com/pricing", checked: D, plans: [
    { name: "Free Forever", m: 0, y: 0 }, { name: "Core", y: 9 }, { name: "Business", y: 17 }] },
  { id: "notion", name: "Notion", group: "Projects & tasks", unit: "seat", src: "https://www.notion.com/pricing", checked: D, plans: [
    { name: "Free", m: 0, y: 0 }, { name: "Plus", m: 10 }, { name: "Business", m: 20 }] },
  // Bookings
  { id: "calendly", name: "Calendly", group: "Bookings & calendar", unit: "seat", job: "booking pages", src: "https://calendly.com/pricing", checked: D, plans: [
    { name: "Free", m: 0, y: 0, note: "Free has one event type and one calendar." }, { name: "Standard", y: 10, adds: "unlimited event types, more calendars, reminders and payments" }, { name: "Teams", y: 16, adds: "round-robin and team scheduling, and routing forms" }] },
  { id: "acuity", name: "Acuity Scheduling", group: "Bookings & calendar", unit: "flat", job: "booking pages", people: "calendars", src: "https://acuityscheduling.com/pricing", checked: "2026-10-27", plans: [
    { name: "Starter", m: 20, y: 16, users: 1 }, { name: "Standard", m: 34, y: 27, users: 6 }, { name: "Premium", m: 69, y: 55, users: 36 }] },
  // Field service
  { id: "jobber", name: "Jobber", group: "Jobs & field service", unit: "flat", rival: "field", src: "https://www.getjobber.com/pricing/", checked: D, plans: [
    { name: "Core", m: 49, y: 29, users: 1, extra: 29 }, { name: "Connect", m: 139, y: 99, users: 1, extra: 29, adds: "automatic reminders and follow-ups, QuickBooks sync, and time and expense tracking" }, { name: "Grow", m: 199, y: 149, users: 1, extra: 29, adds: "job costing, optional line items, two-way texting and custom automations" }, { name: "Plus" }] },
  { id: "housecall-pro", name: "Housecall Pro", group: "Jobs & field service", unit: "flat", rival: "field", src: "https://www.housecallpro.com/pricing/", checked: D, plans: [
    { name: "Basic", m: 79, y: 59, users: 1 }, { name: "Essentials", m: 189, y: 149, users: 5, adds: "QuickBooks sync, flat-rate pricing, employee GPS and checklists" }, { name: "Max", m: 329, y: 299, users: 8, extra: 35, adds: "a sales proposal tool, recurring service plans and open API access" }] },
  // CRM
  { id: "hubspot", name: "HubSpot", group: "Customers & sales (CRM)", unit: "seat", rival: "crm", src: "https://www.hubspot.com/pricing/crm", checked: D, plans: [
    { name: "Free", m: 0, y: 0, max: 2, note: "Free is limited to 1,000 contacts." }, { name: "Starter", m: 20 }, { name: "Professional" }] },
  { id: "pipedrive", name: "Pipedrive", group: "Customers & sales (CRM)", unit: "seat", rival: "crm", src: "https://www.pipedrive.com/en/pricing", checked: D, plans: [
    { name: "Lite", y: 14 }, { name: "Growth", y: 39 }, { name: "Premium", y: 59 }, { name: "Ultimate", y: 79 }] },
  { id: "salesforce", name: "Salesforce", group: "Customers & sales (CRM)", unit: "seat", rival: "crm", src: "https://www.salesforce.com/small-business/pricing/", checked: D, plans: [
    { name: "Starter Suite", m: 25 }, { name: "Pro Suite", y: 100 }] },
  // AI
  { id: "chatgpt", name: "ChatGPT", group: "AI assistants", unit: "seat", job: "an AI assistant", src: "https://openai.com/business/pricing/", checked: D, plans: [
    { name: "Free", m: 0, y: 0 }, { name: "Plus", m: 20, max: 1 }, { name: "Business, standard seat", m: 25, y: 20 }, { name: "Business, premium seat", m: 125, y: 100 }] },
  { id: "claude", name: "Claude", group: "AI assistants", unit: "seat", job: "an AI assistant", src: "https://claude.com/pricing", checked: D, plans: [
    { name: "Free", m: 0, y: 0 }, { name: "Pro", m: 20, y: 200 / 12, max: 1 }, { name: "Team, standard seat", m: 25, y: 20, min: 2 }, { name: "Team, premium seat", m: 125, y: 100, min: 2 }] },
  // Automation: priced by how much it runs
  { id: "zapier", name: "Zapier", group: "Automation", unit: "flat", usage: true, src: "https://zapier.com/pricing", checked: D, plans: [
    { name: "Free", m: 0, y: 0, users: 1, note: "Free is limited to 100 tasks a month." }, { name: "Professional", y: 19.99, users: 1, note: "This is the price for 750 tasks a month." }, { name: "Team", y: 69, users: 25, note: "This is the price for 2,000 tasks a month." }] },
];
