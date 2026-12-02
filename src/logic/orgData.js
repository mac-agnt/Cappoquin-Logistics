/* Agents › Org chart seed for Cappoquin Logistics & Document Storage, Dungarvan, Co. Waterford:
   transport (24 runs, about 528 jobs a day's run), the Dungarvan warehouse on Navitas, and the
   document store on Total Recall. Pulse sits above Eureka, Navitas, Total Recall, Sage and email;
   every integration in the demo is simulated.

   Same schema as the org chart design, so its original data can be pasted in:
   DEPTS, ORCH, AGENTS (built with A), EX, ACT, SCENARIOS and DATA.
   Pulse adds a few optional fields, all safe to leave out:
   - DEPTS[].lead: the team lead's id when it is not the team's own id.
   - shape, tint on any agent: its AgentFace. An agent whose id is an AGENT_DEFS id
     takes that agent's real shape and tint, and Message opens its chat in Agents › Team.
   - ask on any other agent: what its Message button asks Helios instead.
   Team colours are the agent tints in FACE_TINTS, so the chart adds no new colours.
   Records the agents point at are the demo's own (src/ops/seed.ts): CL-4821, CR-77412, HM-2207,
   LP-60318, BX-10482, WX-301 and run R07. */
import { AGENT_DEFS, FACE_SHAPES, FACE_TINTS } from "./data";

const TINT = Object.fromEntries(FACE_TINTS.map((t) => [t[1], { tint: t[0], color: t[2] }]));
const REAL = Object.fromEntries(AGENT_DEFS.map((a) => [a.id, a]));

/* Left to right as a job runs: Thomas's office, then an order from the inbox to the run, the
   delivery and its POD, the warehouse and the document store, and last the price and the bill. */
export const DEPTS = [
  { id: "office", short: "Office", name: "Thomas's office", lead: "briefing", ...TINT.Lemon },
  { id: "transport", short: "Transport", name: "Transport desk", lead: "intake", ...TINT.Coral },
  { id: "dispatch", short: "Dispatch", name: "Dispatch & dockets", lead: "docket", ...TINT.Mint },
  { id: "deliveries", short: "Deliveries", name: "Deliveries & POD", lead: "pod", ...TINT.Violet },
  { id: "warehouse", short: "Warehouse", name: "Warehousing (Navitas)", ...TINT.Teal },
  { id: "storage", short: "Records", name: "Document storage (Total Recall)", ...TINT.Sky },
  { id: "finance", short: "Finance", name: "Pricing & billing", lead: "pricing", ...TINT.Tangerine },
];

const leadOf = (dept) => {
  const d = DEPTS.find((x) => x.id === dept);
  return d ? d.lead || d.id : dept;
};

export const STATUS = { live: "Live", idle: "Idle", approval: "Waiting on a person", planned: "Planned" };

export const ORCH = {
  id: "orch", kind: "orch", dept: null, name: "Helios", status: "live",
  role: "Routes every order, email and request to the right team",
  summary: "Reads transport@, accounts@ and records@, the orders customers send into Eureka by API, and requests from the Eureka and Total Recall portals. It decides which team owns each one and hands it over with the record attached, then follows it to done. Nothing customer-facing, no price and no inventory change goes through without a person.",
  triggers: ["Email to transport@, accounts@ or records@", "An order arrives in Eureka by API", "A request on the Eureka or Total Recall portal", "A Navitas alert", "The 07:00 briefing and the 17:30 evening run"],
  tools: ["Eureka", "Navitas", "Total Recall", "Sage", "Email", "Print queue"],
  outputs: "A routed task with an owner, a due time and the job, pallet or box it belongs to.",
  gate: "Nothing customer-facing, no price and no inventory change goes through without a person.",
  handoffs: [],
  shape: "wide-eyed", tint: TINT.Lime.tint,
};

/* What the orchestrator does, for its card. */
export const DUTIES = [
  ["Reads every email, API order and portal request", "M4 6h16v12H4z M4 7l8 6 8-6"],
  ["Routes each one to the team that owns it", "M16 3h5v5 M4 20 21 3 M21 16v5h-5 M15 15l6 6 M4 4l5 5"],
  ["Holds every reply, price and stock change for a person", "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z M9 12l2 2 4-4"],
];

const A = (id, dept, name, role, status, summary, triggers, tools, outputs, handoffs, gate, extra) => {
  const real = REAL[id];
  return {
    id, dept, kind: id === leadOf(dept) ? "head" : "sub", name, role, status, summary, triggers, tools, outputs,
    handoffs: handoffs || [], gate: gate || "",
    shape: (extra && extra.shape) || (real && real.shape) || "",
    tint: (extra && extra.tint) || (real && real.tint) || "",
    ...(extra || {}),
  };
};

export const AGENTS = [
  /* Thomas's office */
  A("briefing", "office", "Operations Briefing", REAL.briefing.role, "idle",
    "Reads Eureka, Navitas, Total Recall, Sage and the shared inboxes overnight and posts the 07:00 briefing. This morning it put three things in front of Thomas: the loads waiting on a price, the WX-301 reading in chilled bay C2, and R13 and R20 without a driver.",
    ["Every weekday at 07:00", "A team lead escalates overnight"], ["Eureka", "Navitas", "Total Recall", "Sage", "Approvals"],
    "One briefing with at most three things that need Thomas, each with one action.", ["office.approvals", "office.report"]),
  A("evening", "office", "Evening run", REAL.evening.role, "live",
    "Three agents on one routine at 17:30: Job Intake clears the afternoon's emails, Docket prepares tomorrow's packs and Pricing queues the day's irregular loads for Thomas. Tonight R13 and R20 are held until Dermot has a driver on each.",
    ["Every weekday at 17:30"], ["Eureka", "Print queue", "Sage", "Approvals"],
    "Tomorrow's run ready to release and today's deliveries ready to price.", ["intake", "docket", "pricing"],
    "Runs are released by Dermot and prices are set by Thomas. The routine only prepares."),
  A("office.approvals", "office", "Approval Router", "Sends each decision to the right person", "live",
    "Runs every request through the rules: prices and anything customer-facing go to Thomas, drivers and runs to Dermot, Sage batches to Gráinne, warehouse exceptions to Paul. When Thomas is away, Dermot takes his approvals.",
    ["A decision is raised", "A request sits unanswered for 2 hours"], ["Approvals", "Tasks", "Email"],
    "Each request in the right queue with its record, owner and due time.", ["briefing"],
    "It routes requests. Only a person approves them.", { ask: "What needs my decision today?" }),
  A("office.report", "office", "Weekly Report", "Writes Monday's one-page operations report", "idle",
    "Counts last week from the systems themselves: jobs run, runs released, PODs still out, loads waiting on a price, pallets in and out and boxes retrieved. It reports counts only, never revenue it cannot see.",
    ["Mondays at 08:00"], ["Eureka", "Navitas", "Total Recall", "Sage"],
    "A one-page report filed against the week for Thomas, Dermot and Paul.", ["briefing"], "",
    { ask: "How did last week's runs go?" }),

  /* Transport desk */
  A("intake", "transport", "Job Intake", REAL.intake.role, "live",
    "Reads transport@ and the Eureka portal and builds each booking as a draft for Siobhán or Aisling. CL-4821 from Knockmeal Foods came in this morning: 3 pallets, 1,200 kg, Dungarvan to Naas tomorrow, docket attached. Blackwater's Athlone job has no weight, so it is held, not guessed.",
    ["An email lands in transport@", "A booking on the Eureka customer portal"], ["Email", "Eureka", "Customer portals", "Tasks"],
    "A draft job with every field sourced, ready for a person to approve into Eureka.", ["transport.dupes", "dispatch.runs", "docket"],
    "Nothing is submitted to Eureka until a person approves the draft. It never guesses a weight, a pallet count, an address or a date."),
  A("transport.dupes", "transport", "Duplicate Check", "Stops the same order being booked twice", "live",
    "Checks every incoming order against Eureka before a draft is made. Decies resent DP-55120 by email this morning; it was booked through the portal yesterday and is already on R12, so no second job was made.",
    ["A new email or portal booking", "A customer reference matches an open job"], ["Eureka", "Email"],
    "A match to the existing job, or a clear all-new flag on the draft.", ["intake"], "",
    { ask: "Were any orders sent twice today?" }),
  A("transport.api", "transport", "API Orders", "Matches API orders to the dockets that follow", "live",
    "Watches the orders Corrán and Faythe send straight into Eureka. Corrán's dockets follow by email, so it pairs each one with its job: the docket for CR-77412, the Swords store order, arrived from Rachel Doyle and matched on reference and pallets.",
    ["An order batch arrives by API", "A docket email names an API order"], ["Eureka", "Email"],
    "Every API order with its docket attached, or flagged while the docket is still to come.", ["docket"], "",
    { ask: "Which Corrán orders are still missing a docket?" }),
  A("transport.replies", "transport", "Customer Replies", "Drafts the reply when a booking is missing something", "approval",
    "When a booking can't be made safely it drafts the question back to the customer. Blackwater Agri's six pallets to Athlone have no weight anywhere in the email, so a short reply asking for weights is waiting for Siobhán.",
    ["Intake holds a draft for a missing field"], ["Email", "Eureka"],
    "A reply in the desk's own words, parked until someone reads it.", ["intake"],
    "Every reply waits for Siobhán or Aisling. Sending is simulated in the demo.", { ask: "Which bookings are waiting on the customer?" }),

  /* Dispatch & dockets */
  A("docket", "dispatch", "Docket", REAL.docket.role, "live",
    "Prepares customer docket copies and run packs, and tracks each print from prepared to requested to confirmed. R07 Kildare's pack for tomorrow is prepared, with two copies of each Knockmeal docket and a return copy for the POD. CR-77412 was planned on R02 before Corrán's docket arrived, so it was flagged until the docket matched.",
    ["A job is planned onto a run", "A customer docket arrives", "The 17:30 evening run"], ["Eureka", "Print queue", "Email"],
    "A pack per run: dockets in the right number of copies, a run sheet and return copies for signature.", ["dispatch.print", "pod"],
    "A pack only counts as printed when a person confirms it."),
  A("dispatch.runs", "dispatch", "Run Planner", "Suggests which run each new job fits", "live",
    "Checks tomorrow's 24 runs by region, pallets and weight and suggests where a job fits. CL-4821 fits R07 Kildare beside the two Knockmeal loads for Naas and Newbridge, inside the rigid's pallet and weight limits.",
    ["A job is approved for tomorrow", "A run is changed"], ["Eureka"],
    "A suggested run with the load after it goes on, and why.", ["docket", "dispatch.drivers"],
    "Dermot moves jobs between runs. The agent only suggests.", { ask: "Which of tomorrow's jobs aren't on a run yet?" }),
  A("dispatch.drivers", "dispatch", "Driver Cover", "Checks every run has a driver and a vehicle", "approval",
    "Watches tomorrow's plan for a run without a driver or a vehicle. R13 Nenagh and R20 Clonmel and New Ross still need a driver; both packs can be prepared, but neither run is ready until Dermot puts someone on it.",
    ["Tomorrow's plan changes", "15:00 each weekday"], ["Eureka", "Tasks"],
    "A short list of runs not covered, with who is free from the relief list.", ["office.approvals"],
    "Drivers are assigned by Dermot.", { ask: "Which runs need a driver tomorrow?" }),
  A("dispatch.print", "dispatch", "Print Queue", "Sends packs to print and waits for a person", "live",
    "Sends prepared packs to the transport office printer and keeps three states apart: prepared, print requested and confirmed printed. Nine of tomorrow's packs are confirmed, six are prepared and nine are still to start.",
    ["A pack is prepared", "Someone presses Confirm printed"], ["Print queue", "Eureka"],
    "Every run's pack in a known print state.", ["docket"],
    "Only a person marks a pack printed. Printing is simulated in the demo.", { ask: "Which run packs are printed for tomorrow?" }),
  A("dispatch.checks", "dispatch", "Delivery Checks", "Checks addresses and windows before a run goes", "idle",
    "Reads each of tomorrow's jobs for anything a driver would hit at the door. One Eircode does not match its town, and one delivery window closes before the run reaches the area.",
    ["A job is planned", "16:00 each weekday"], ["Eureka"],
    "A short exception list for Dispatch, each with the job attached.", ["dispatch.runs"],
    "It flags problems. It never changes an address or a window.", { ask: "Which of tomorrow's jobs have a problem?" }),

  /* Deliveries & POD */
  A("pod", "deliveries", "POD", REAL.pod.role, "live",
    "Matches returned signed dockets to their jobs and files them. Three scans this afternoon matched on reference and pallets and are ready for a check; two need a person, one with no printed name and one signed for a pallet fewer than we sent. It found LP-60318 from September in seconds.",
    ["A signed docket is scanned", "A customer asks for a POD"], ["Eureka", "Email", "Tasks"],
    "Every POD attached to its job, or flagged with the reason.", ["pod.scan", "pod.replies", "finance.sage"],
    "It never attaches a POD it isn't sure of, and the paper docket stays the record."),
  A("pod.scan", "deliveries", "Scan Reader", "Reads each scanned docket", "live",
    "Reads the reference, pallet count, signature, printed name and condition notes from every scan and says how sure it is. A torn wrap noted on one docket was read as a check, not a pass.",
    ["A batch of scans lands"], ["Eureka"],
    "A read of each docket with a confidence beside every field.", ["pod"], "",
    { ask: "Which scanned dockets need a check?" }),
  A("pod.archive", "deliveries", "POD Search", "Finds any POD in seconds", "idle",
    "Finds a POD by reference, consignee, town or date. LP-60318: Lismore Paper to Geraghty Print Finishers, Galway, signed by Maura Geraghty, with the scan attached.",
    ["Someone searches", "A customer asks for proof of delivery"], ["Eureka"],
    "The POD, its scan and the job it belongs to.", ["pod.replies"], "",
    { ask: "Find the Geraghty POD from September" }),
  A("pod.replies", "deliveries", "POD Replies", "Prepares the reply when a customer asks for a POD", "idle",
    "Attaches the scan and drafts the reply when a customer asks for proof of delivery. Suirvale's monthly audit pack is drafted from their signed dockets.",
    ["A POD request by email"], ["Email", "Eureka"],
    "A reply with the scan attached, waiting for a person.", ["pod"],
    "A person sends every reply. Sending is simulated in the demo.", { ask: "Which customers asked for a POD this week?" }),

  /* Warehousing (Navitas) */
  A("warehouse", "warehouse", "Warehouse Watch", "Reads Navitas and raises warehouse exceptions", "live",
    "Reads Navitas, and Suirvale's stock on Total Recall, and turns anything wrong into a task with an owner. WX-301: probe C2-3 read above 5 °C for 42 minutes overnight with Ardfinnan Dairy pallets in the bay. Nobody owns it yet.",
    ["A Navitas alert", "A count doesn't match its order", "Every hour on the chilled store"], ["Navitas", "Total Recall", "Tasks"],
    "A warehouse exception with the pallets, the readings and an owner.", ["warehouse.chilled", "warehouse.goodsin", "office.approvals"],
    "Navitas is the system of record. The agent raises tasks; it never changes inventory."),
  A("warehouse.goodsin", "warehouse", "Goods In", "Follows each delivery from the bay to its location", "live",
    "Follows every inbound order from arrival to putaway. Faythe's Rosslare container, FH-ASN-1207, lists 22 pallets and receiving has counted 20 so far, so it raised WX-302 for Ger.",
    ["A delivery is booked in", "Receiving scans a pallet"], ["Navitas"],
    "Each inbound order counted against its notice, with any gap raised.", ["warehouse"], "",
    { ask: "What's due into the warehouse today?" }),
  A("warehouse.chilled", "warehouse", "Chilled Watch", "Reads the chilled store probes", "live",
    "Reads the probes in C1 to C3 and keeps the record customers ask for. The C2 readings behind WX-301 are kept with the Ardfinnan pallets they touch, ready if Ardfinnan asks for temperature records.",
    ["A probe reading every 10 minutes"], ["Navitas"],
    "A temperature record per bay, and an exception when a bay leaves 2 to 5 °C.", ["warehouse"],
    "It reports readings. Paul or Ger decide what happens to the stock.", { ask: "What happened in chilled bay C2 overnight?" }),
  A("warehouse.expiry", "warehouse", "Expiry & Batches", "Watches batch dates for customers who ask", "idle",
    "Checks batch and expiry dates against what each customer asked to be told. A Copper Coast tonic batch expires in 11 days, and they asked to hear at 14, so WX-303 is open.",
    ["Daily at 06:00"], ["Navitas"],
    "A note per batch that crosses a customer's line.", ["warehouse"], "",
    { ask: "Which batches are close to their date?" }),
  A("warehouse.picks", "warehouse", "Picks & Loads", "Lines up goods-out orders with tomorrow's runs", "live",
    "Matches each goods-out order to the transport job that collects it, so a picked order and its run line up on the dock. Fourteen orders are on the floor today, from picking to dispatched.",
    ["A goods-out order is created", "A run is planned"], ["Navitas", "Eureka"],
    "Each picked order tied to its job and run.", ["dispatch.runs"], "",
    { ask: "Which goods-out orders are still being picked?" }),

  /* Document storage (Total Recall) */
  A("storage", "storage", "Records Desk", "Puts every box request on the right list", "live",
    "Reads requests from the Total Recall Envision portal and records@ and puts each on Orla's or Niall's list. RQ-2291 from Keane Dalton Solicitors is urgent: box BX-10482 by 15:00 for a client meeting.",
    ["A request on the Total Recall portal", "An email to records@"], ["Total Recall", "Email", "Tasks"],
    "Every retrieval, return and collection with an owner and a due time.", ["storage.retrievals", "storage.custody"],
    "Total Recall is the system of record. Box moves are scanned by Orla or Niall, never by the agent."),
  A("storage.retrievals", "storage", "Retrievals", "Plans retrievals onto the local van", "live",
    "Finds each box's location and plans it onto the local run. BX-10482 is in Store 2, Aisle K, Bay 14, Level 3; Suirside's three boxes are already staged for R21.",
    ["A retrieval is assigned", "The local run is planned"], ["Total Recall", "Eureka"],
    "A pick list by aisle and a place on R21 or R22.", ["storage.custody"], "",
    { ask: "Where is box BX-10482?" }),
  A("storage.custody", "storage", "Chain of Custody", "Keeps every box's history", "idle",
    "Keeps each box's record from collection to put-away and back. BX-10482 has six entries since it was collected from The Mall in 2019, the last one Sinéad Walsh's request this morning.",
    ["A box is scanned anywhere"], ["Total Recall"],
    "A custody log a customer or auditor can read.", ["storage"], "",
    { ask: "Show the custody log for BX-10482" }),
  A("storage.collections", "storage", "Collections", "Books new box collections", "idle",
    "Books new archive boxes in for collection and barcoding. Copper Coast Housing has 24 boxes of closed tenancy files to collect tomorrow (RQ-2292); Déise Engineering's 36 went in this morning.",
    ["A collection request"], ["Total Recall", "Eureka"],
    "A collection on the local run and barcodes ready for intake.", ["storage.retrievals"], "",
    { ask: "Which box collections are booked?" }),

  /* Pricing & billing */
  A("pricing", "finance", "Pricing", REAL.pricing.role, "approval",
    "Lines up each irregular load with comparable past jobs so Thomas can price it in seconds. HM-2207 for Helvick Marine, two pallets and a crated outboard engine to Newbridge, has five comparables between €138 and €155. It suggests; nothing is saved until Thomas says a price.",
    ["A load with no rate card is delivered", "The 17:30 evening run"], ["Eureka", "Sage", "Approvals"],
    "An evening pricing queue, each load with its comparables and a suggestion.", ["finance.rates", "finance.sage"],
    "It never saves a price on its own, never invents a tariff and never prices a job whose details are unclear."),
  A("finance.rates", "finance", "Rate Cards", "Applies agreed rate cards in one batch", "live",
    "Prices jobs for customers on an agreed card, Corrán to March 2027, Faythe, Decies and Suirvale, and groups them so Thomas approves each customer in one go.",
    ["A rate-card job is delivered"], ["Eureka", "Sage"],
    "One batch per customer at the agreed rate, ready for approval.", ["pricing", "finance.sage"],
    "Thomas approves each batch. Anything off-card stays in his queue.", { ask: "Which rate-card jobs are ready to approve?" }),
  A("finance.sage", "finance", "Sage Batch", "Builds the invoice batch for Gráinne", "live",
    "Builds the Sage batch from jobs that have a price and a POD attached. Thirteen of yesterday's priced jobs are held back until their signed dockets come in.",
    ["A job is priced", "A POD is attached"], ["Sage", "Eureka"],
    "A batch ready to post, and a list of what is held and why.", ["finance.storage"],
    "Gráinne posts every batch. Posting is simulated in the demo."),
  A("finance.storage", "finance", "Storage Billing", "Counts boxes for the monthly storage invoice", "idle",
    "Counts boxes held and retrievals per customer from Total Recall at month end: 16,007 boxes across five storage customers, with each retrieval charged at its agreed fee.",
    ["The last working day of the month"], ["Total Recall", "Sage"],
    "A storage line per customer for Gráinne to check.", ["finance.sage"],
    "Gráinne checks the counts before anything is invoiced.", { ask: "How many boxes do we hold for each customer?" }),
];

/* Faces: agents without a real Pulse face take their team's tint and a shape no one else in the team has. */
const SHAPES = FACE_SHAPES.map((s) => s[0]);
DEPTS.forEach((d, di) => {
  const team = AGENTS.filter((a) => a.dept === d.id);
  const used = new Set(team.map((a) => a.shape).filter(Boolean));
  let k = di * 5;
  team.forEach((a) => {
    if (!a.tint) a.tint = d.tint;
    if (a.shape) return;
    while (used.has(SHAPES[k % SHAPES.length])) k++;
    a.shape = SHAPES[k % SHAPES.length];
    used.add(a.shape);
    k++;
  });
});

/* What each agent handles, for the inspector. */
export const EX = {
  "orch": ["Routing every email, API order and portal request", "Holding replies and prices for a person", "The 07:00 briefing and the 17:30 evening run"],
  "briefing": ["The 07:00 briefing", "What needs Thomas today", "Overnight readings and requests"],
  "evening": ["The afternoon's emails", "Tomorrow's packs", "Today's pricing queue"],
  "office.approvals": ["Prices to Thomas", "Drivers and runs to Dermot", "Sage batches to Gráinne"],
  "office.report": ["Monday's one-pager", "Counts from every system", "PODs still out"],
  "intake": ["Booking emails", "Portal bookings", "Drafts for review"],
  "transport.dupes": ["Repeated orders", "Customer reference matches", "Portal and email overlap"],
  "transport.api": ["Corrán API orders", "Faythe API orders", "Dockets that follow by email"],
  "transport.replies": ["Missing weights", "Unclear addresses", "Replies for the desk to send"],
  "docket": ["Customer docket copies", "Run packs", "Print states"],
  "dispatch.runs": ["Run suggestions", "Pallet and weight limits", "Tomorrow's unplanned jobs"],
  "dispatch.drivers": ["Runs without a driver", "Vehicles in the workshop", "The relief list"],
  "dispatch.print": ["Print requests", "Confirmed printed", "Packs still to start"],
  "dispatch.checks": ["Eircodes against towns", "Delivery windows", "Site notes"],
  "pod": ["Signed docket matching", "POD exceptions", "POD search"],
  "pod.scan": ["Reference and pallets", "Signature and printed name", "Condition notes"],
  "pod.archive": ["Search by reference", "Search by consignee or town", "Scans on file"],
  "pod.replies": ["POD requests", "Audit packs", "Replies with the scan"],
  "warehouse": ["Navitas alerts", "Warehouse exceptions", "Suirvale stock on Total Recall"],
  "warehouse.goodsin": ["Inbound notices", "Counts against notices", "Putaway"],
  "warehouse.chilled": ["Probe readings", "Bays outside 2 to 5 °C", "Temperature records"],
  "warehouse.expiry": ["Batch dates", "Customer notice periods", "Expiry notes"],
  "warehouse.picks": ["Goods-out orders", "Pick progress", "Orders to runs"],
  "storage": ["Portal requests", "records@ emails", "Urgent retrievals"],
  "storage.retrievals": ["Box locations", "Pick lists by aisle", "The local van run"],
  "storage.custody": ["Custody log", "Seal checks", "Audit history"],
  "storage.collections": ["New box collections", "Barcodes", "Intake counts"],
  "pricing": ["Irregular loads", "Comparable jobs", "The evening pricing queue"],
  "finance.rates": ["Agreed rate cards", "Batch approval", "Card end dates"],
  "finance.sage": ["Jobs ready to invoice", "Jobs held for a POD", "Batches for Gráinne"],
  "finance.storage": ["Boxes held per customer", "Retrieval fees", "Month-end counts"],
};

/* What each agent is doing now. Live agents with more than one line cycle through them. */
export const ACT = {
  "orch": ["Routing a booking email to Transport", "Matching a portal request to Records", "Holding a customer reply for Siobhán", "Passing WX-301 to the Warehouse"],
  "briefing": ["Next briefing tomorrow at 07:00"],
  "evening": ["Clearing the afternoon's emails", "Preparing tomorrow's packs", "Queuing today's irregular loads"],
  "office.approvals": ["Routing HM-2207's price to Thomas", "Sending R13 and R20 to Dermot", "Nudging a request open 2 hours"],
  "office.report": ["Next report Monday at 08:00"],
  "intake": ["Drafting CL-4821 for Siobhán", "Reading a docket attachment", "Holding Blackwater's job for weights"],
  "transport.dupes": ["Checking DP-55120 against Eureka", "Matching a portal booking", "Checking a customer reference"],
  "transport.api": ["Matching Corrán's docket to CR-77412", "Reading Faythe's order batch", "Waiting on two Corrán dockets"],
  "transport.replies": ["Blackwater reply is with Siobhán"],
  "docket": ["Preparing R07's pack", "Counting docket copies per run", "Waiting on a confirmed print"],
  "dispatch.runs": ["Fitting CL-4821 onto R07", "Checking R07 against the rigid's limits", "Placing tomorrow's unplanned jobs"],
  "dispatch.drivers": ["R13 and R20 are with Dermot"],
  "dispatch.print": ["Sending R12's pack to the print queue", "Waiting for Confirm printed on R09", "Nine of 24 packs confirmed"],
  "dispatch.checks": ["Next check at 16:00"],
  "pod": ["Matching three scans to their jobs", "Holding a docket with no printed name", "Filing an electronic POD from Eureka"],
  "pod.scan": ["Reading Scan_4482", "Checking a pallet count", "Reading a condition note"],
  "pod.archive": ["Waiting for a search"],
  "pod.replies": ["Suirvale audit pack drafted"],
  "warehouse": ["Raising WX-301 for chilled bay C2", "Reading tonight's Navitas counts", "Checking a pallet on hold"],
  "warehouse.goodsin": ["Counting FH-ASN-1207, 20 of 22", "Booking in Ardfinnan's chilled load", "Putting away Knockmeal's PO-8812"],
  "warehouse.chilled": ["Reading probe C2-3", "Logging bay C1 at 3.4 °C", "Filing the overnight C2 readings"],
  "warehouse.expiry": ["Next check at 06:00"],
  "warehouse.picks": ["Tracking Faythe's picks for 15:00", "Tying KF-SO-19047 to its run", "Marking CC-SO-2281 packed"],
  "storage": ["Putting RQ-2291 on Orla's list", "Reading a records@ email", "Booking Copper Coast's collection"],
  "storage.retrievals": ["Locating BX-10482 in Store 2", "Staging Suirside's three boxes", "Planning R21's box drops"],
  "storage.custody": ["BX-10482 has six entries"],
  "storage.collections": ["24 boxes booked for tomorrow"],
  "pricing": ["HM-2207 is waiting on Thomas"],
  "finance.rates": ["Grouping Faythe's rate-card jobs", "Applying Corrán's card", "Checking Decies's jobs against the card"],
  "finance.sage": ["Holding 13 jobs for their POD", "Building the batch for Gráinne", "Matching priced jobs to PODs"],
  "finance.storage": ["Next count at month end"],
};

/* Workflows the Run button plays: [agent id, what it does at that step], and the line it ends on. */
export const SCENARIOS = [
  { id: "email", name: "Email becomes a job", done: "Done. CL-4821 is a draft on R07 for Siobhán to approve. Nothing went into Eureka without her.", steps: [
    ["orch", "Úna Breathnach's email for CL-4821 lands in transport@ and goes to the Transport desk."],
    ["intake", "Reads the email and the docket: 3 pallets at 400 kg, Dungarvan to Naas tomorrow."],
    ["transport.dupes", "Checks Eureka. No job carries CL-4821, so this one is new."],
    ["dispatch.runs", "R07 Kildare has room beside the two Knockmeal loads. Suggests it there."],
    ["docket", "Notes two copies of Knockmeal's docket and a return copy for the R07 pack."],
    ["office.approvals", "Puts the draft in front of Siobhán. Approving it creates the job in Eureka (simulated)."]]},
  { id: "api", name: "An API order waits for its docket", done: "Done. CR-77412 has its docket and is ready for R02. Nothing needs Thomas.", steps: [
    ["orch", "Corrán's API creates CR-77412 in Eureka for the Swords store, planned on R02."],
    ["docket", "The job needs Corrán's own docket and none has arrived. Flags it."],
    ["orch", "Rachel Doyle emails the docket for CR-77412 to transport@."],
    ["transport.api", "Matches it to the API order on reference, store and pallets."],
    ["docket", "Prepares two copies for R02's pack and clears the flag."]]},
  { id: "price", name: "An irregular load gets priced", done: "Done. HM-2207 is first in tonight's queue, waiting on Thomas's price.", steps: [
    ["pod", "HM-2207 is delivered to Newbridge. The electronic POD from Eureka is attached."],
    ["pricing", "Two pallets and a crated outboard engine: no rate card fits."],
    ["pricing", "Finds five comparable loads priced between €138 and €155. Suggests about €145."],
    ["office.approvals", "Puts it at the top of Thomas's evening queue. Nothing is saved until he says a price."]]},
  { id: "chilled", name: "The chilled store runs warm", done: "Done. WX-301 is with Paul. Nothing in Navitas was changed.", steps: [
    ["warehouse.chilled", "Probe C2-3 reads above 5 °C from 03:10 to 03:52."],
    ["warehouse", "Raises WX-301 with the readings and the Ardfinnan pallets in C2."],
    ["briefing", "Puts it in the 07:00 briefing as one of three things for Thomas."],
    ["office.approvals", "Sends it to Paul Hennessy. What happens to the stock is his call."]]},
  { id: "box", name: "An urgent box retrieval", done: "Done. BX-10482 is on Orla's list for 15:00. Nothing needs Thomas.", steps: [
    ["orch", "Sinéad Walsh asks for BX-10482 through the Total Recall portal, by 15:00."],
    ["storage", "Marks RQ-2291 urgent and puts it on Orla's list."],
    ["storage.retrievals", "Store 2, Aisle K, Bay 14, Level 3. Plans it onto the local van."],
    ["storage.custody", "Opens the next custody entry. It is closed when Niall scans the box out."]]},
  { id: "pod", name: "A customer asks for an old POD", done: "Done. The Geraghty POD is attached to a reply, waiting for a person to send it.", steps: [
    ["orch", "Lismore Paper asks for proof of their September delivery to Galway."],
    ["pod.archive", "Finds LP-60318, signed by Maura Geraghty, scan on file."],
    ["pod.replies", "Drafts the reply with the scan attached and parks it for Aisling."]]},
];

/* Data layer: what each team keeps in the shared database, and which agents use each table. */
export const DATA = {
  office: { name: "Office data", tables: [["Briefings", ["briefing"]], ["Approvals", ["office.approvals", "pricing", "transport.replies"]], ["Reports", ["office.report"]], ["Evening runs", ["evening"]]] },
  transport: { name: "Transport data", tables: [["Inbound emails", ["intake", "transport.dupes"]], ["Job drafts", ["intake", "transport.replies"]], ["API orders", ["transport.api", "transport.dupes"]], ["Customer accounts", ["intake", "finance.rates"]]] },
  dispatch: { name: "Dispatch data", tables: [["Jobs", ["docket", "dispatch.runs", "dispatch.checks"]], ["Runs", ["dispatch.runs", "dispatch.drivers"]], ["Drivers and vehicles", ["dispatch.drivers"]], ["Docket packs", ["docket", "dispatch.print"]], ["Print requests", ["dispatch.print"]]] },
  deliveries: { name: "Delivery data", tables: [["PODs", ["pod", "finance.sage"]], ["Docket scans", ["pod.scan", "pod"]], ["POD requests", ["pod.replies", "pod.archive"]]] },
  warehouse: { name: "Warehouse data", tables: [["Pallets in stock", ["warehouse", "warehouse.expiry"]], ["Goods in", ["warehouse.goodsin"]], ["Goods out", ["warehouse.picks"]], ["Temperature readings", ["warehouse.chilled"]], ["Warehouse exceptions", ["warehouse", "office.approvals"]]] },
  storage: { name: "Records data", tables: [["Boxes", ["storage", "storage.retrievals", "finance.storage"]], ["Box requests", ["storage", "storage.collections"]], ["Custody log", ["storage.custody"]]] },
  finance: { name: "Billing data", tables: [["Prices", ["pricing", "finance.rates"]], ["Rate cards", ["finance.rates"]], ["Comparable jobs", ["pricing"]], ["Sage batches", ["finance.sage"]], ["Storage billing", ["finance.storage"]]] },
};

/* The one database underneath. */
export const DB = {
  name: "Cappoquin Logistics database",
  blurb: "One copy of every job, run, pallet and box across transport, the Dungarvan warehouse and the document store. Agents read and prepare here; anything that reaches a customer, sets a price or changes stock waits for a person.",
  syncs: ["Eureka", "Navitas", "Total Recall", "Sage", "Email", "Print queue"],
};

/* The connectors: each tool that used to be a silo, what it holds, where that lands and who
   watches it. Re-skin them here. Every one is live: the demo shows the tools working, and every
   write back to them is simulated.
   - id: the tool's key in the brand logo file under components/, which draws its mark.
   - last: when it last synced. note: an optional line of reassurance under what it brings in.
   - holds: what sits in the tool, with a count each (sample figures, like the rest of the seed).
   - feeds: the DATA teams it lands in. by: the agent that looks after it (an agent id, or "orch"). */
export const CONNECTORS = [
  { id: "eureka", name: "Eureka", status: "live", last: "Last sync 2 minutes ago",
    brings: "Brings in jobs, runs, drivers, vehicles and electronic PODs. Corrán and Faythe send their orders here by API.",
    note: "Pulse prepares the job. A person approves it before anything is written back (simulated).",
    holds: [["Jobs", "128,412"], ["Runs", "5,976"], ["Vehicles", "45"], ["Drivers", "32"]],
    feeds: ["transport", "dispatch", "deliveries"], by: "intake", how: "Worked by" },
  { id: "email", name: "Email", status: "live", last: "Last read just now",
    brings: "Brings in transport@, accounts@ and records@: bookings, customer dockets and POD requests.",
    note: "Helios reads and files. Nothing is sent without a person.",
    holds: [["Threads", "48,310"], ["Dockets attached", "21,904"], ["Bookings by email", "9,842"], ["POD requests", "1,284"]],
    feeds: ["office", "transport", "deliveries"], by: "orch", how: "Read by" },
  { id: "navitas", name: "Navitas", status: "live", last: "Last sync 1 minute ago",
    brings: "Brings in stock by pallet, goods in, goods out and the chilled store's readings from the Dungarvan warehouse.",
    note: "Navitas stays the system of record. Pulse reads it and raises tasks.",
    holds: [["Pallets stored", "1,594"], ["Pallet spaces", "2,000"], ["Goods-in orders", "14,906"], ["Goods-out orders", "22,418"]],
    feeds: ["warehouse"], by: "warehouse", how: "Watched by" },
  { id: "totalrecall", name: "Total Recall", status: "live", last: "Last sync 3 minutes ago",
    brings: "Brings in boxes, their locations, requests from the Envision portal and the custody log, and Suirvale's warehouse stock.",
    note: "Box moves are scanned by Orla and Niall. Pulse never moves a box on its own.",
    holds: [["Boxes held", "16,007"], ["Storage customers", "5"], ["Requests", "9,384"], ["Custody events", "71,220"]],
    feeds: ["storage", "warehouse"], by: "storage", how: "Watched by" },
  { id: "sage", name: "Sage", status: "live", last: "Last sync 4 minutes ago",
    brings: "Brings in customer accounts and invoice batches, and takes priced jobs once Gráinne posts them.",
    note: "Posting to Sage is simulated in the demo.",
    holds: [["Customer accounts", "17"], ["Invoice batches", "412"], ["Invoices", "96,310"], ["Storage invoices", "1,860"]],
    feeds: ["finance"], by: "finance.sage", how: "Kept in step by" },
  { id: "printqueue", name: "Print queue", status: "live", last: "Printer ready",
    brings: "Takes docket copies and run packs to the transport office printer.",
    note: "A pack is printed only when someone confirms it. Simulated in the demo.",
    holds: [["Packs prepared", "4,310"], ["Print requests", "6,204"], ["Confirmed printed", "6,190"], ["Pages", "48,770"]],
    feeds: ["dispatch"], by: "dispatch.print", how: "Watched by" },
];

/* What each table holds and where it comes from: [rows, the connector that feeds it or ""].
   Keyed by the table names in DATA. Sample figures; a table with no connector is made in Pulse. */
export const TABLE_ROWS = {
  "Briefings": ["212", ""], "Approvals": ["1,046", ""], "Reports": ["94", ""], "Evening runs": ["210", ""],
  "Inbound emails": ["48,310", "email"], "Job drafts": ["9,842", ""], "API orders": ["31,470", "eureka"], "Customer accounts": ["17", "sage"],
  "Jobs": ["128,412", "eureka"], "Runs": ["5,976", "eureka"], "Drivers and vehicles": ["77", "eureka"], "Docket packs": ["4,310", ""], "Print requests": ["6,204", "printqueue"],
  "PODs": ["121,306", "eureka"], "Docket scans": ["38,712", ""], "POD requests": ["1,284", "email"],
  "Pallets in stock": ["1,594", "navitas"], "Goods in": ["14,906", "navitas"], "Goods out": ["22,418", "navitas"], "Temperature readings": ["412,880", "navitas"], "Warehouse exceptions": ["1,137", ""],
  "Boxes": ["16,007", "totalrecall"], "Box requests": ["9,384", "totalrecall"], "Custody log": ["71,220", "totalrecall"],
  "Prices": ["126,940", ""], "Rate cards": ["10", ""], "Comparable jobs": ["2,940", ""], "Sage batches": ["412", "sage"], "Storage billing": ["1,860", "sage"],
};
