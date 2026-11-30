import type { TourStep } from "../types";

const HEAD: TourStep = { selector: "main h1", title: "The page", body: "" };
const search = (what: string): TourStep => ({ selector: "main input[type=search]", title: "Search", body: `Type here to find ${what} fast. The list narrows as you type.` });

/** A one-minute walk around a page, by guide id. Three or four stops, each one sentence or two. */
export const TOURS: Record<string, TourStep[]> = {
  "etsy-overview": [
    { ...HEAD, body: "This is how your Etsy shop is doing: sales, costs and profit for the period you pick." },
    { selector: "main select", title: "Pick the period", body: "Change the period and every number on the page follows." },
    { text: "Orders", title: "Behind the numbers", body: "Use the buttons to open the orders, listings and supplier payments that the numbers come from." },
  ],
  "etsy-orders": [
    { ...HEAD, body: "Every paid Etsy order arrives here on its own. Your job is to enter what you paid and how you shipped." },
    search("a buyer or an order number"),
    { selector: "main table", title: "One row per order", body: "Open a row to enter the supplier cost, shipping cost and tracking. The profit works itself out." },
    { text: "Recalculate", title: "Recalculate costs", body: "After changing a product's price or an extra cost, use this to bring older orders up to date. It shows what would change first." },
  ],
  "etsy-products": [
    { ...HEAD, body: "Each Etsy listing as a product. It needs a type, a supplier and prices before its orders can be costed." },
    { selector: "main select", title: "Filters", body: "Find the products that still have no supplier, no prices or variations to check." },
    { selector: "main table", title: "The list", body: "Tick several products to give them a type or a supplier in one go, or open one to enter its prices." },
  ],
  "settings-product-types": [
    { ...HEAD, body: "Each kind of product you sell has its own sizes and its own way of writing a SKU." },
    { selector: "main [role=tablist], main nav", title: "Your types", body: "Pick a type to change its sizes and SKU format, or add a new type." },
    { text: "Template", title: "The SKU template", body: "This is the pattern every SKU of the type follows. Tap the ⓘ for what the words in braces mean. The examples underneath show the result." },
  ],
  customers: [
    { ...HEAD, body: "Everyone who buys from or talks to you. Open a person to see everything about them." },
    search("a customer by name or email"),
    { selector: "main select", title: "Filters", body: "Narrow the list by type, status, tag, owner or number of orders." },
    { selector: "main table", title: "The list", body: "Open a row to see the customer's page: orders, tickets, deals, tasks and notes." },
  ],
  leads: [
    { ...HEAD, body: "People who might become customers. Work them from new to converted." },
    { selector: "main [role=tablist], main [role=group]", title: "Status tabs", body: "Each tab is a status, and the number shows how many leads are in it." },
    { selector: "main table", title: "Your leads", body: "Change a lead's status right in its row. When one is serious, use Convert to create the customer and the deal in one step." },
  ],
  deals: [
    { ...HEAD, body: "Each possible sale, laid out by stage." },
    { selector: "main select", title: "Pipeline", body: "Each pipeline has its own stages. Pick the one you want." },
    { text: "List", title: "Board or list", body: "The board lets you drag a deal to the next stage. The list shows the same deals as a table." },
  ],
  tasks: [
    { ...HEAD, body: "Things someone needs to do: calls, follow-ups and reminders." },
    { selector: "main [role=tablist], main [role=group]", title: "Overdue, today and next", body: "Switch between what is overdue, due today, due soon, or all of it." },
    { selector: "main input[type=checkbox]", title: "Tick when done", body: "Tick a task to mark it done. It moves out of the way but is kept." },
  ],
  tickets: [
    { ...HEAD, body: "Every customer conversation is a ticket. Use this list to see what is open and what is late." },
    search("a ticket by number, like T-123, or by words"),
    { selector: "main select", title: "Filters", body: "Narrow by channel, priority or type. Use Show and Whose tickets to see what is yours." },
    { selector: "main table", title: "The list", body: "Open a ticket to reply, assign it and change its status. Badges show if a deadline is close or missed." },
  ],
  inbox: [
    { ...HEAD, body: "New customer messages from every channel, oldest waiting first." },
    { text: "Waiting on us", title: "Waiting on us", body: "Shows only the conversations where the customer spoke last, so nobody is left unanswered." },
    { selector: "main ul, main [role=list]", title: "The conversations", body: "Click one to read it beside the list, then reply, add a private note or use a saved reply." },
  ],
  campaigns: [
    { ...HEAD, body: "Your email campaigns and how each one did." },
    { text: "Templates", title: "Templates and audiences", body: "A campaign is a template (the email) sent to an audience (the people). Set those up from the menu on the left." },
    { selector: "main table", title: "Campaign report", body: "Open a campaign to see how many were delivered, opened and clicked, and which links people clicked." },
  ],
  suppliers: [
    { ...HEAD, body: "The suppliers who make what you sell, with their contacts and purchasing details." },
    search("a supplier"),
    { selector: "main table", title: "The list", body: "Open a supplier to see its contacts, lead time and the products it supplies with their costs." },
  ],
  dashboard: [
    { ...HEAD, body: "Your CRM at a glance. A good place to start the day." },
    { text: "Quick actions", title: "Quick actions", body: "Add a customer, deal, task, ticket or campaign without going to its page first." },
  ],
  // ---- the rest of the pages: a short walk each, pointing at what is on the page ----
  "settings-extra-costs": [
    { ...HEAD, body: "Costs that are not the product itself, such as packaging or a payment fee, and how they are worked into each order." },
    { selector: "main table", title: "Your extra costs", body: "Each row is one cost. Change it here and use Recalculate on the Etsy orders page to bring older orders up to date." },
  ],
  "settings-channels": [
    { ...HEAD, body: "The places you sell, such as Etsy and your own shop." },
    { selector: "main table, main ul", title: "Your channels", body: "Each channel has its own fees and its own orders. Turn one off here when you stop selling there." },
  ],
  "customers-import": [
    { ...HEAD, body: "Bring in many customers at once from a spreadsheet." },
    { text: "template", title: "Start from the template", body: "Download the template, fill it in, and keep the column names as they are." },
    { selector: "main input[type=file]", title: "Choose your file", body: "Pick the file, then check it first. Nothing is saved until you confirm, and rows with problems are listed so you can fix them." },
  ],
  "customers-form": [
    { ...HEAD, body: "The details of one customer. Only the name is needed; add the rest when you have it." },
    { selector: "main form", title: "The form", body: "Every field has a label. Marketing consent should only be ticked if the customer agreed to emails." },
  ],
  customer: [
    { ...HEAD, body: "Everything about one customer in one place." },
    { selector: "main [role=tablist]", title: "Tabs", body: "Switch between their details, orders, tickets, deals, tasks, notes and history." },
    { text: "Edit", title: "Change details", body: "Use Edit to fix a name, address or consent. Every change is recorded in the history." },
  ],
  contacts: [
    { ...HEAD, body: "The people at your business customers and suppliers." },
    search("a person by name or email"),
    { selector: "main table", title: "The list", body: "Open a row to see who they work for and what you have said to them." },
  ],
  accounts: [
    { ...HEAD, body: "Business customers, such as funeral homes. An account groups the people who work there." },
    search("an account by name"),
    { selector: "main table", title: "The list", body: "Open an account to see its contacts, deals and orders together." },
  ],
  account: [
    { ...HEAD, body: "One business customer: who works there and what you have done together." },
    { selector: "main [role=tablist]", title: "Tabs", body: "Move between its people, deals, tickets and notes." },
  ],
  ticket: [
    { ...HEAD, body: "One conversation with a customer, from the first message to the answer." },
    { selector: "main textarea", title: "Reply or note", body: "Write to the customer, or keep a private note for your team. Canned replies save typing." },
    { text: "Status", title: "Status", body: "Move the ticket along as you work so nobody answers it twice." },
  ],
  "etsy-orders-detail": [
    { ...HEAD, body: "One Etsy order. Enter what you paid the supplier and for shipping and the profit works itself out." },
    { selector: "main form, main input", title: "Costs", body: "Fill in the cost fields. Nothing here is sent back to Etsy." },
  ],
  "etsy-listings": [
    { ...HEAD, body: "Your Etsy listings as they are on Etsy." },
    { selector: "main table", title: "The list", body: "Use it to check a listing's title, price and whether it is linked to a product." },
  ],
  "etsy-variations": [
    { ...HEAD, body: "A quick check that each product's options match what Etsy sells." },
    { selector: "main table", title: "To check", body: "Open a product, confirm its sizes and options, and the page counts it done." },
  ],
  "etsy-product": [
    { ...HEAD, body: "One product: its type, supplier and the price you pay for each size." },
    { selector: "main input, main select", title: "Details", body: "Choose the type and supplier first, then enter the prices. Orders for this product are costed from them." },
  ],
  "etsy-skus": [
    { ...HEAD, body: "Compares the SKUs you generate with the ones on Etsy so mistakes are found early." },
    { selector: "main table", title: "Differences", body: "A row appears only when a SKU does not match. Fix it on Etsy or in the product." },
  ],
  "etsy-payments": [
    { ...HEAD, body: "What you have paid your suppliers, and what is still owed." },
    { selector: "main table", title: "Payments", body: "Record a payment when you send money so the totals stay right." },
  ],
  "campaigns-new": [
    { ...HEAD, body: "Make an email campaign in a few steps: name it, pick an audience and a template, then schedule it." },
    { selector: "main form", title: "The steps", body: "You can save a draft at any time. Nothing is sent until you start it." },
  ],
  campaign: [
    { ...HEAD, body: "One campaign: what it says, who it goes to and how it did." },
    { text: "Report", title: "The report", body: "Opens, clicks and unsubscribes are counted per person, not per click." },
  ],
  "campaign-templates": [
    { ...HEAD, body: "The emails you reuse. Merge fields fill in each person's name." },
    { selector: "main table, main ul", title: "Your templates", body: "Open one to edit it, preview it, or send yourself a test." },
  ],
  "campaign-lists": [
    { ...HEAD, body: "Audiences: a fixed list you build, or a segment that updates itself from rules." },
    { selector: "main table, main ul", title: "Your audiences", body: "The reachable count leaves out people who unsubscribed or never agreed to emails." },
  ],
  "campaign-lists-one": [
    { ...HEAD, body: "One audience and the people in it." },
    { selector: "main table", title: "Members", body: "Search the members, add people, or for a segment see who matches right now." },
  ],
  "campaign-suppressions": [
    { ...HEAD, body: "Addresses that must never get a campaign, such as people who unsubscribed." },
    { selector: "main table", title: "The list", body: "Adding an address here stops all campaign email to it. Removing one should only be done if the person asked." },
  ],
  subscribers: [
    { ...HEAD, body: "People who agreed to hear from you." },
    search("a subscriber by email"),
  ],
  supplier: [
    { ...HEAD, body: "One supplier: contacts, what they supply and what you owe them." },
    { selector: "main [role=tablist]", title: "Tabs", body: "Move between their details, people, products and notes." },
  ],
  "supplier-form": [
    { ...HEAD, body: "The details of a supplier. Add a type so reports can group them." },
    { selector: "main form", title: "The form", body: "Name and type are the main fields. You can add contacts after saving." },
  ],
  reports: [
    { ...HEAD, body: "Sales, support, campaigns, customers and suppliers in numbers." },
    { selector: "main select, main [role=tablist]", title: "Pick a report", body: "Change the report or the period and the page updates." },
    { text: "Export", title: "Export", body: "Download the figures as a spreadsheet. Only managers and admins can." },
  ],
  "my-account": [
    { ...HEAD, body: "Your own sign-in details." },
    { selector: "main form", title: "Your details", body: "Change your name or password here. Nobody else can see your password." },
  ],
  "settings-users": [
    { ...HEAD, body: "Who can sign in, and what each person is allowed to do." },
    { selector: "main table", title: "The team", body: "Each person has one role. Change it here, or switch someone off when they leave." },
  ],
  "settings-audit": [
    { ...HEAD, body: "A record of who changed what, and when." },
    { selector: "main table", title: "The log", body: "Filter by person or kind of change. Entries cannot be edited or deleted." },
  ],
  "settings-types": [
    { ...HEAD, body: "The choices in the drop-down lists, such as customer types and ticket types." },
    { selector: "main [role=tablist], main select", title: "Pick a list", body: "Choose a list, then add, rename or switch off a choice. No update to the system is needed." },
  ],
  "settings-tags": [
    { ...HEAD, body: "Labels you can put on customers, leads and more." },
    { selector: "main table, main ul", title: "Your tags", body: "Rename or remove a tag here and it changes everywhere it is used." },
  ],
  "settings-custom-fields": [
    { ...HEAD, body: "Extra fields of your own on customers, deals and other records." },
    { selector: "main table, main ul", title: "Your fields", body: "Pick where it appears and what kind of answer it takes, such as text, date or a choice." },
  ],
  "settings-pipelines": [
    { ...HEAD, body: "The stages a deal moves through, from new to won or lost." },
    { selector: "main [role=tablist], main select", title: "Pick a pipeline", body: "Order the stages the way your selling really goes. The default pipeline is used for new deals." },
  ],
  "settings-sla": [
    { ...HEAD, body: "How quickly you promise to answer and to solve a ticket." },
    { selector: "main table", title: "Policies", body: "A policy that is switched off is ignored. The times count only inside business hours." },
  ],
  "settings-canned": [
    { ...HEAD, body: "Ready-made replies you can drop into a ticket." },
    { selector: "main table, main ul", title: "Your replies", body: "Keep them short and kind. Staff pick one in a ticket and can still change the words." },
  ],
  "settings-hours": [
    { ...HEAD, body: "When your team is working. Support deadlines only count these hours." },
    { selector: "main form, main table", title: "The week", body: "Set the hours for each day and mark days off." },
  ],
  "settings-email": [
    { ...HEAD, body: "The address the CRM sends email from, and its limits." },
    { selector: "main form", title: "Sender settings", body: "Send a test to yourself after any change to be sure it works." },
  ],
  "settings-email-accounts": [
    { ...HEAD, body: "The mailboxes the CRM reads so customer email becomes tickets." },
    { selector: "main table", title: "Your mailboxes", body: "Test one after adding it. The last-read time and any error show here." },
  ],
  "settings-integrations": [
    { ...HEAD, body: "Connections to the shop, Etsy and other channels." },
    { selector: "main form, main section", title: "Each connection", body: "Keys are stored encrypted and never shown again. Ask an admin to change them." },
  ],
  "settings-supplier-logins": [
    { ...HEAD, body: "Sign-ins for your suppliers to see only their own orders." },
    { selector: "main table", title: "Logins", body: "Create one per supplier. Remove it when the relationship ends." },
  ],
  "settings-deployments": [
    { ...HEAD, body: "When the live site updates with new work." },
    { selector: "main form, main section", title: "Schedule", body: "Choose automatic, set times, or paused. Deploy now applies waiting changes at once." },
  ],
  "settings-help-feedback": [
    { ...HEAD, body: "What people said about the help pages." },
    { selector: "main table", title: "Feedback", body: "Pages with many not-helpful votes are the ones to rewrite first." },
  ],
  "settings-environment": [
    { ...HEAD, body: "Test mode lets you try things on a copy of your data without touching the real thing." },
    { selector: "main section, main form", title: "The copy", body: "Switch test mode on to use the copy, and off to go back to live. Delete the copy when you are done." },
  ],
  "settings-trash": [
    { ...HEAD, body: "Things that were deleted and can still be brought back." },
    { selector: "main table", title: "Deleted items", body: "Restore one to put it back exactly as it was." },
  ],
  "settings-home": [
    { ...HEAD, body: "All the settings, grouped by what they are for." },
    { selector: "main a", title: "Pick a group", body: "Open any card. What you can see depends on your role." },
  ],
};

export const hasTour = (topicId: string) => !!TOURS[topicId];
