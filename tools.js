// The After Five Toolkit: one entry per calculator.
// The Worker uses this to render /tools and /tools/<slug>. The calculators themselves
// live in public/costing-suite.html (the six costing tools) and public/assets/stack.js
// (Software Stack, with its rules in stack-engine.js and prices in stack-catalogue.js). If a formula changes there, update "how" here too.
//
// Regions: every tool except New employee is currency-neutral. New employee ships with
// New Zealand defaults only. Other regions stay "not yet available" until their payroll
// figures are checked against an official source; never fill them in from memory.

export const REGIONS = {
  NZ: { name: "New Zealand", status: "available", note: "ACC levy 0.67% as an editable default. Leave costs are entered by you, line by line. Check the ACC rate with ACC and your leave obligations with Employment New Zealand before relying on them." },
  US: { name: "United States", status: "planned" },
  AU: { name: "Australia", status: "planned" },
  UK: { name: "United Kingdom", status: "planned" }
};

export const TOOLS = [
  {
    slug: "start-up-costs",
    tab: "startup",
    name: "Start-up costs",
    question: "What will it cost to start my business?",
    title: "Start-up cost calculator",
    description: "Add up every one-off cost of opening your doors, then add a contingency buffer for the things that always come up.",
    helps: "Deciding how much money you need before you launch, and where most of it goes.",
    needs: ["A list of one-off costs: registration and legal, website and setup, equipment, branding, opening stock, deposits", "A rough amount for each (quotes beat guesses)", "How much buffer you want for surprises (it starts at 10%)"],
    how: ["Subtotal = the sum of every line you add.", "Contingency = subtotal × your buffer %.", "Total to launch = subtotal + contingency.", "It also tells you which category is the biggest slice."],
    includes: ["Every one-off cost you enter", "A percentage buffer on top"],
    excludes: ["Monthly running costs (use Monthly operating)", "Your own living costs while you get going (use Can I go full-time?)", "Tax, GST/VAT/sales tax and financing costs"],
    limits: "It's only as good as the list you give it. It doesn't know typical costs for your industry or location."
  },
  {
    slug: "bill-of-materials",
    tab: "bom",
    name: "Bill of materials",
    question: "Am I pricing my products correctly?",
    title: "Product pricing calculator (bill of materials)",
    description: "Work out what one unit really costs to make, including your time, then find the price that hits your target margin.",
    helps: "Setting a price that covers materials, your time and overhead, and still makes money.",
    needs: ["Each material or component, how many you use per unit and what each costs", "How many minutes one unit takes you", "What your time is worth per hour", "Packaging or overhead per unit", "The margin you're aiming for"],
    how: ["Materials = sum of (quantity × unit cost).", "Labour = minutes ÷ 60 × hourly rate.", "Cost per unit = materials + labour + overhead.", "Suggested price = cost per unit ÷ (1 − margin). Margin is capped at 94.9% so the maths stays sensible.", "Profit per unit = suggested price − cost per unit."],
    includes: ["Materials, your time and per-unit overhead", "Margin on the selling price (not markup on cost)"],
    excludes: ["Fixed monthly costs like rent (spread those yourself, or use Monthly operating)", "Marketplace, payment or shipping fees unless you add them as a line", "Sales tax, GST or VAT"],
    limits: "Margin and markup are different: a 50% margin means doubling your cost, not adding half. Check the suggested price against what customers will actually pay."
  },
  {
    slug: "monthly-operating-costs",
    tab: "opex",
    name: "Monthly operating",
    question: "What does it cost to run my business?",
    title: "Monthly operating cost calculator",
    description: "List your recurring running costs to see what you need to earn every month just to stand still.",
    helps: "Knowing your break-even point before profit, and which costs dominate.",
    needs: ["Every recurring cost, by category: premises, people, software, utilities, insurance, marketing", "The monthly amount for each (divide annual bills by 12)"],
    how: ["Monthly running cost = the sum of every line.", "Per year = monthly × 12.", "The breakdown shows your four biggest categories."],
    includes: ["Every recurring cost you enter, as a monthly amount"],
    excludes: ["One-off costs (use Start-up costs)", "Cost of the goods you sell (use Bill of materials)", "Tax on profit and loan repayments"],
    limits: "The \"break even\" figure here means covering running costs. It doesn't include what it costs to make what you sell."
  },
  {
    slug: "new-employee-cost",
    tab: "emp",
    name: "New employee",
    question: "Can I afford to hire someone?",
    title: "True cost of an employee calculator",
    description: "A wage is never the whole story. Add ACC, the leave you pay for, setup and extras to see what a hire really costs per year and per hour.",
    helps: "Deciding whether you can afford a hire, and what they cost all-in compared with their wage.",
    needs: ["Hourly rate and hours per week, or an annual salary", "The ACC levy rate (pre-filled with a New Zealand default)", "Each type of leave you will pay for, as a yearly amount: annual leave, public holidays, sick leave, cover while they're away", "One-off setup: equipment, onboarding", "Other annual costs: software seats, phone, training"],
    how: ["Gross wage = hourly rate × hours per week × 52, or the salary you enter.", "ACC = gross wage × ACC/levies %.", "Leave = the sum of the leave lines you add.", "True annual cost = gross wage + ACC + leave + other annual costs.", "First year = true annual cost + one-off setup.", "Effective hourly cost = true annual cost ÷ (hours per week × 52)."],
    includes: ["The ACC percentage you enter, applied to the gross wage", "Every leave line you add", "Setup and other annual costs you enter"],
    excludes: ["Employer payroll taxes outside New Zealand", "Employer retirement contributions such as KiwiSaver (add them under Other annual if you want them counted)", "Any leave you don't add as a line, and overtime", "Recruitment fees, redundancy and any tax effects"],
    limits: "Built around New Zealand employment. It isn't payroll or tax advice, and the default rates can change. Check them with Inland Revenue, ACC, Employment New Zealand or your accountant.",
    regional: true
  },
  {
    slug: "going-digital-costs",
    tab: "digital",
    name: "Going digital",
    question: "What will it cost to go digital?",
    title: "Going digital cost calculator",
    description: "Website, email, payments and tools, as recurring and one-off lines, so the subscriptions never surprise you.",
    helps: "Seeing the real first-year cost of moving a business online.",
    needs: ["Each tool or service, whether it's monthly or one-off, and its price"],
    how: ["Recurring = the sum of monthly lines.", "One-off = the sum of one-off lines.", "First-year total = one-off + recurring × 12.", "It also points out your biggest monthly line."],
    includes: ["Every recurring and one-off cost you enter"],
    excludes: ["Annual-only bills unless you divide them by 12", "Your own time setting things up", "Price rises after the first year"],
    limits: "Subscription prices change often and many have introductory rates. Use today's actual price, not the headline offer."
  },
  {
    slug: "can-i-go-full-time",
    tab: "leap",
    name: "Can I go full-time?",
    question: "Can I afford to go full-time?",
    title: "Can I afford to quit my job? calculator",
    description: "Put the pay and benefits you'd give up next to what the business costs to run, and see what you'd need to sell every month to cover it all.",
    helps: "Deciding whether, and when, to leave a job for your business.",
    needs: ["Your take-home pay per month", "The value of benefits you'd lose (retirement contributions, insurance, phone)", "Business running costs per month (it can pull this from Monthly operating)", "Your start-up cost (it can pull this from Start-up costs), and whether to spread it", "A tax and safety buffer %", "Your gross margin, and optionally your average sale"],
    how: ["Monthly start-up share = start-up cost ÷ months, only if you choose to spread it.", "Subtotal = take-home pay + lost benefits + running costs + start-up share.", "To cover = subtotal + subtotal × buffer %.", "Sales needed per month = to cover ÷ gross margin.", "Per week = monthly ÷ 4.333. Per working day = monthly ÷ 21.", "With an average sale, units = sales needed ÷ average sale, rounded up."],
    includes: ["Replacing your take-home pay, not your gross salary", "A single percentage buffer for tax and safety"],
    excludes: ["Your actual income tax (the buffer stands in for it)", "Seasonality and slow months", "Savings you might live on while you ramp up"],
    limits: "This is a target, not a forecast. It tells you what you'd need to sell, not whether you will."
  },
  {
    slug: "software-stack",
    name: "Software Stack",
    question: "What am I really paying for software?",
    title: "Software stack cost calculator",
    description: "Pick the products and plans you pay for, add your seats, and see what you spend a year, what you could cut, and what you'd spend after. Take it away as an Excel plan with renewal reminders.",
    helps: "Finding unused seats, plans that are bigger than you need, tools that overlap, and the few times moving up a plan costs less.",
    needs: ["Each app or subscription you pay for, and which plan you're on", "How many seats you pay for, and how many people really use it", "Your bill, if you pay something different from the list price", "Renewal dates for anything you pay yearly, if you have them", "For anything not listed: its name, price and seats"],
    how: ["Your yearly spend = the list price for your plan and seats, or your own bill if you type it in.", "Suggestions are worked out in order: tools you hardly use, unused seats, a better plan, then a yearly plan. Each one is worked out on what's left after the one before, so nothing is counted twice.", "Your spend after = your spend now, less the suggestions you tick.", "We tick a suggestion for you only when your answers support it. Free plans, plans with a limit, yearly plans and dropping one tool for another are always yours to check first.", "If your bill is higher than the list price, we take the same share off your bill, so tax and add-ons never look like a saving.", "Savings on yearly plans start at your next renewal, so we show those separately."],
    includes: ["Published US prices for the most common small business tools, with the date we checked each one", "Per-seat, per-location and flat prices, and paying for extra people", "What you'd give up by moving down a plan, for most tools", "Renewal dates, and reminders for your own calendar", "Any other subscription you type in"],
    excludes: ["New-customer discounts, because they run out", "Usage charges, add-ons, card fees and tax", "The time and cost of moving to a different tool"],
    limits: "Prices change. We stop using a price if we haven't checked it in 90 days, and you can always type in your own. Compare the features before you move to a lower plan.",
    standalone: true
  }
];

// The AI tools section on the Software Stack page. Every fact comes from the company's own help
// pages, listed in `sources`. Re-check them all when you change `checked`.
export const AI_LIMITS = {
  checked: "December 22, 2026",
  // General meanings, not any one company's rules. Shown in the order people need them.
  words: [
    ["Limit", "How much you can use an AI tool before it asks you to wait. Think of a phone plan with a set amount of data. You may also see “usage limit” or “allowance”."],
    ["Reset", "When your allowance fills back up, so you can carry on. You don't have to do anything or pay. You just wait for the time it shows you."],
    ["Session", "The stretch of time a limit covers, such as five hours. When it ends, your allowance for it fills back up."],
    ["Weekly limit", "A second, bigger allowance that covers the whole week. You can have plenty left for today and still run out for the week."],
    ["Prompt", "What you type to the AI: a question, a request or an instruction. It's also called a message."],
    ["Chat", "One conversation. The AI usually rereads the earlier messages each time you reply, so a long chat uses up your allowance faster than a new one."],
    ["Model", "The “brain” that answers you. Most tools offer a quick one for everyday jobs and a stronger one for hard jobs. The stronger one usually uses more of your allowance."],
    ["Token", "A small piece of text, often part of a word. It's how AI companies measure how much you've used. Longer questions, files and answers use more tokens."],
    ["Credits", "Units some tools count or charge by, like credit on a prepaid phone. Check whether unused ones carry over or disappear."]
  ],
  example: {
    title: "What that looks like in a day",
    note: "A made-up example, for a tool with a five-hour session that starts with your first message.",
    steps: [["9:00 am", "You send your first message. Your five hours start."], ["11:30 am", "You've used your allowance. The tool says you've hit your limit and can carry on at 2:00 pm."], ["2:00 pm", "Your limit resets. You can use it again, and you haven't paid anything extra."]]
  },
  tips: [
    ["Start free and keep count.", "Use the free plan for two weeks and note each time you hit a limit. If it only happens now and then, waiting is cheaper than paying."],
    ["Know when your clock starts.", "Claude's five hours start with your first message. Send one a few hours before your busiest stretch, and your allowance can fill back up partway through it."],
    ["Do big jobs before your weekly reset.", "Paid Claude plans have a weekly limit that resets on the same day and time each week. Look yours up, then use what's left before it refills."],
    ["Make each message count.", "Put related questions in one message and start a new chat for a new topic. Long chats, big files, web search and the strongest models use up your allowance faster."],
    ["Don't waste a spare reset.", "Claude and Codex (ChatGPT's coding tool) sometimes give paid accounts a free extra reset, so you can fill back up early instead of waiting. It's worth most when you've run out with days still to wait, and least the day before you'd refill anyway. They expire, so check the date."],
    ["Pay when waiting costs you more.", "If limits stop your work most weeks, a paid plan may be worth it. Try it monthly before you commit to a year."]
  ],
  tools: [
    { name: "ChatGPT", facts: [["Free", "Everyday text chats are unlimited, within its fair use rules. File uploads, image creation and data analysis each have their own limit."], ["Fills back up", "ChatGPT tells you when you can try again. If one tool runs out, you can still chat."], ["Spare resets", "For Codex, its coding tool. Look in Settings, then Usage & billing. You can use one once part of your allowance is below 80%. Unused ones expire."]], sources: [["OpenAI's free plan help", "https://help.openai.com/en/articles/9275245-chatgpt-free-tier-faq"], ["how Codex resets work", "https://help.openai.com/en/articles/20001498-how-resets-work-in-codex"]] },
    { name: "Claude", facts: [["Free", "A limit for each session. How many messages you get depends on demand, and on how long your chats and files are."], ["Fills back up", "Every five hours. Paid plans also have a weekly limit, which resets at a set time for your account. See it in Settings, then Usage."], ["Spare resets", "Given to eligible plans now and then. Look for “Reset for free” in Settings, then Usage. You lose unused ones if you cancel or move to a lower plan."]], sources: [["Claude's getting started guide", "https://support.claude.com/en/articles/8114491-getting-started-with-claude"], ["usage limits", "https://support.claude.com/en/articles/11647753-how-do-usage-and-length-limits-work"], ["limit resets", "https://support.claude.com/en/articles/17007452-what-is-a-limit-reset"]] },
    { name: "Gemini", facts: [["Free", "A standard allowance. Harder questions, stronger models and longer chats use it faster."], ["Fills back up", "Every five hours, until you reach a weekly limit. See it in Settings, then Usage limits."], ["Already paying?", "Google Workspace business plans include Gemini, so check yours before you buy another AI tool."]], sources: [["Gemini's limits", "https://support.google.com/gemini/answer/16275805?hl=en"], ["Gemini for work accounts", "https://support.google.com/gemini/answer/14620100"]] },
    { name: "Microsoft Copilot at work", facts: [["How it's counted", "Some features use Copilot Credits. Your organization sets the monthly limit."], ["Fills back up", "At the start of each month. Unused credits don't carry over."]], sources: [["Microsoft's Copilot Credits guide", "https://learn.microsoft.com/en-us/copilot/implement/usage-based-billing-copilot-credits-cost"]] }
  ]
};

export const toolBySlug = (slug) => TOOLS.find((t) => t.slug === slug);
