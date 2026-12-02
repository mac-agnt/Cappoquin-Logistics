/* Signatures (Work › Signatures): seed data for the e-sign tab.
   Re-skin per client like data.js: people, documents and wording all live here.
   Times are minutes before the page loads, so the demo always reads as recent.
   Cappoquin Logistics: every signature here is a demo signature and nothing is sent anywhere.
   Rates and charges are never written into a document: they sit in a schedule the parties agree. */

const D = 1440, H = 60;

/* Who is signed in. Envelopes with this email show "Your turn to sign". */
export const SIGN_ME = { name: "Thomas Kiely", email: "thomas@cappoquinlogistics.example" };

/* One colour per signer, in the order they are added. Muted enough to read on dark and light. */
export const SIGN_COLORS = ["#5b8def", "#d98a3a", "#a07ad6", "#2fa39a"];

/* Shown in the audit trail next to each signer's IP. */
export const SIGN_WHERE = "Dungarvan, IE";

/* Closing clauses every seeded document shares. */
export const SIGN_COMMON_CLAUSES = [
  ["Notices", "Notices under this agreement are given in writing to the addresses above, or by email to the named contacts, and take effect on the next working day."],
  ["Entire agreement", "This document is the whole agreement between the parties on its subject. It replaces any earlier understanding, written or spoken."],
  ["Governing law", "This agreement is governed by the laws of Ireland. The parties submit to the jurisdiction of the Irish courts."]
];

/* Documents render as real pages. `sides` label the two signature columns; `org`/`addr` set the letterhead. */
export const SIGN_DOCS = {
  "haulage-terms": {
    title: "Haulage Terms 2027", ref: "CQ-HT-2027-011",
    intro: "This agreement is made between Cappoquin Logistics Ltd of Shandon Industrial Estate, Dungarvan (“Cappoquin Logistics”) and Knockmeal Foods Ltd of Dungarvan, Co. Waterford (“the Customer”). It sets the terms Cappoquin Logistics carries the Customer's goods on for 2027.",
    sides: ["For Cappoquin Logistics Ltd", "For Knockmeal Foods Ltd"],
    clauses: [
      ["Services", "Palletised road haulage from Dungarvan to delivery points across Ireland, on Cappoquin Logistics' scheduled runs or on a dedicated vehicle by arrangement."],
      ["Bookings", "Bookings are made by email to transport@, on the Eureka customer portal or by API. Each booking gives the pallet count, the weight of each pallet, the delivery address with Eircode and any delivery window. A booking without weights is not planned until they are given."],
      ["Dockets", "The Customer's own docket travels with every load, in two copies. The consignee signs and prints their name on the return copy, which is the proof of delivery."],
      ["Charges", "Charges follow the rate schedule the parties agree in writing. Loads outside that schedule, such as long lengths or crated machinery, are quoted before they are collected."],
      ["Claims", "Shortage or visible damage is noted on the docket at delivery. Claims are made in writing within seven days of delivery, with the docket reference."]
    ]
  },
  "storage": {
    title: "Document Storage Agreement", ref: "CQ-DS-2027-004",
    intro: "This agreement is made between Cappoquin Logistics Ltd of Shandon Industrial Estate, Dungarvan (“Cappoquin Logistics”) and Copper Coast Housing Association of Tramore, Co. Waterford (“the Customer”) for the storage of the Customer's archive boxes.",
    sides: ["For Cappoquin Logistics Ltd", "For Copper Coast Housing Association"],
    clauses: [
      ["Boxes", "Cappoquin Logistics collects, seals and barcodes each box and records it in Total Recall with its contents description and retention date."],
      ["Retrievals", "Retrievals are requested through the Total Recall portal or by email to records@. Standard requests go out on the next working day's local run. Urgent requests are handled the same day where possible."],
      ["Authorised requesters", "Only the people the Customer names in writing may request or receive a box. The list is kept in Total Recall and changed only on the Customer's written instruction."],
      ["Chain of custody", "Every movement of a box is scanned and logged with the time, the person and the place. The Customer can read the log for any box on request."],
      ["Charges", "Storage and retrieval charges are as set out in the schedule the parties agree in writing."],
      ["Destruction", "Secure destruction is not part of this agreement. Boxes are only ever returned to the Customer."]
    ]
  },
  "warehouse-sla": {
    title: "Warehouse Service Level Agreement", ref: "CQ-WH-2026-019",
    intro: "This agreement is made between Cappoquin Logistics Ltd of Shandon Industrial Estate, Dungarvan (“Cappoquin Logistics”) and Ardfinnan Dairy Co-op of Ardfinnan, Co. Tipperary (“the Customer”) for chilled and ambient storage at the Dungarvan warehouse.",
    sides: ["For Cappoquin Logistics Ltd", "For Ardfinnan Dairy Co-op"],
    clauses: [
      ["Goods in", "Inbound loads booked a working day ahead are received, counted against the advance notice and put away the same day. Any difference is reported to the Customer before the end of that day."],
      ["Stock records", "Navitas is the record of the Customer's stock. Pulse and the warehouse team read it; nobody changes a count without a scan on the floor."],
      ["Chilled storage", "Chilled bays are held between 2 and 5 °C and probed every ten minutes. A reading outside that range is reported to the Customer's named contact the same working day, with the readings."],
      ["Temperature records", "The Customer may ask for the temperature record of any bay that held its pallets, for any period, and receives it within two working days."],
      ["Picking", "Orders received before 12:00 are picked for the next day's run, first expiry first out."]
    ]
  },
  "retrieval": {
    title: "Retrieval Authorisation, BX-10482", ref: "RQ-2291",
    intro: "This authorises the release of one archive box held for Keane Dalton Solicitors LLP of Waterford (“the Customer”) by Cappoquin Logistics Ltd, at the request of the Customer's authorised requester.",
    sides: ["Authorised for Cappoquin Logistics Ltd", "Received for Keane Dalton Solicitors"],
    clauses: [
      ["Box", "BX-10482, barcode CL00073374: commercial matter files 2016, ref range KD-16-0400 to KD-16-0460. Held at Store 2, Aisle K, Bay 14, Level 3."],
      ["Requested by", "Sinéad Walsh, office manager, through the Total Recall portal. She is on the Customer's list of authorised requesters."],
      ["Release", "The box is released only to Sinéad Walsh or a person she names in writing, and the driver checks the receiver's name before handing it over."],
      ["Custody", "The release and the return are scanned and logged in Total Recall against the box."],
      ["Return", "On return the seal is checked and the box goes back to its location, or the difference is reported to the Customer."]
    ]
  },
  "rate-card": {
    title: "Rate Card Agreement 2026 to 2027", ref: "CQ-RC-2026-002",
    intro: "This agreement is made between Cappoquin Logistics Ltd (“Cappoquin Logistics”) and Corrán Retail Group of Ballycoolin, Dublin 15 (“the Customer”) for deliveries to the Customer's stores and distribution centre.",
    sides: ["For Cappoquin Logistics Ltd", "For Corrán Retail Group"],
    clauses: [
      ["Rates", "Per-pallet rates by delivery zone are set out in Schedule A and hold until 31 March 2027."],
      ["Orders", "The Customer sends orders by API into Eureka. The Customer's store docket follows by email and travels with the load."],
      ["Outside the card", "Extra runs, timed deliveries and anything not in Schedule A are quoted by Cappoquin Logistics before they are booked."],
      ["Review", "The parties meet before the end of the term to agree any change to Schedule A."]
    ]
  },
  "relief-driver": {
    title: "Relief Driver Agreement", ref: "CQ-HR-2026-031",
    intro: "This agreement is made between Cappoquin Logistics Ltd (“the Company”) and Tadhg Morrissey of Abbeyside, Dungarvan (“the Driver”) for relief driving on the Company's runs.",
    sides: ["For Cappoquin Logistics Ltd", "Driver"],
    clauses: [
      ["Runs", "The Driver covers runs the transport manager offers from the relief list. The Driver may accept or decline each offer."],
      ["Licence", "The Driver holds a full category C licence, a current Driver CPC card and a digital tachograph card, and shows them before the first run."],
      ["Dockets", "The Driver carries the run pack, has each consignee sign and print their name on the return copy, and hands the signed copies in at the end of the run."],
      ["Pay", "Pay for each run is agreed in writing with the transport manager before the run."]
    ]
  },
  "intake": {
    title: "Box Intake Receipt", ref: "RQ-2289",
    intro: "Cappoquin Logistics Ltd confirms it has received the archive boxes below from Déise Engineering Ltd of Dungarvan (“the Customer”) for storage under the Customer's document storage agreement.",
    sides: ["Received for Cappoquin Logistics Ltd", "Handed over for Déise Engineering Ltd"],
    clauses: [
      ["Boxes", "36 standard archive boxes, finance records, collected sealed from the Customer's office."],
      ["Barcodes", "Each box was barcoded on arrival and recorded in Total Recall with its contents description."],
      ["Condition", "All 36 boxes arrived sealed and undamaged."]
    ]
  },
  "site-access": {
    title: "Delivery Site Access", ref: "KW-SA-0218", org: "KERRIGAN WHOLESALE", addr: "Naas, Co. Kildare",
    intro: "This agreement is made between Kerrigan Wholesale Ltd of Naas (“the Site”) and Cappoquin Logistics Ltd (“the Carrier”) for deliveries to the Site's goods-in yard.",
    sides: ["For Kerrigan Wholesale Ltd", "For Cappoquin Logistics Ltd"],
    clauses: [
      ["Access", "Deliveries run Monday to Friday, 07:00 to 15:00, through the goods-in gate. Rigid vehicles only; artics by appointment."],
      ["Booking in", "Each delivery is booked in with the goods-in office the day before, quoting the customer's docket reference."],
      ["Signing", "The goods-in clerk signs and prints their name on the Carrier's return copy for every delivery."]
    ]
  },
  "nda": {
    title: "Mutual Non-Disclosure Agreement", ref: "CQ-NDA-2026-006",
    intro: "This agreement is made between Cappoquin Logistics Ltd and Comeragh Cold Store Ltd ahead of talks about sharing chilled capacity over the Christmas peak.",
    sides: ["For Cappoquin Logistics Ltd", "For Comeragh Cold Store Ltd"],
    clauses: [
      ["Confidential information", "Customer names, volumes, rates and anything marked confidential that either party shares during the talks."],
      ["Use", "Confidential information is used only for the talks, and shared only with staff who need it for that purpose."],
      ["Duration", "These obligations last for two years from signing, whether or not an agreement follows."]
    ]
  }
};

/* What "From Canvas" offers. `doc` points at SIGN_DOCS. */
export const SIGN_CANVAS_PICKS = [
  { name: "Haulage terms 2027 template.pdf", where: "Templates", meta: "2 pages", doc: "haulage-terms" },
  { name: "Déise box intake receipt.pdf", where: "Document storage / Déise Engineering", meta: "1 page", doc: "intake" },
  { name: "Kerrigan Wholesale site access.pdf", where: "Transport / Delivery sites", meta: "1 page", doc: "site-access" },
  { name: "Comeragh Cold Store NDA.pdf", where: "Company / Warehouse", meta: "2 pages", doc: "nda" }
];

/* Envelopes in the Sent list, newest work first. `party` is the signature column (0 left, 1 right).
   The first one (`env-knockmeal`) signs itself a little after it is first opened, to show the flow. */
export const SIGN_ENVELOPES = [
  { id: "env-knockmeal", title: "Knockmeal Foods haulage terms 2027", doc: "haulage-terms", status: "waiting", sentAgo: 3 * D + 2 * H,
    message: "Hi Úna, the 2027 haulage terms we went through last week. Sign where marked and they apply from 1 January. Thomas",
    signers: [
      { name: "Thomas Kiely", email: "thomas@cappoquinlogistics.example", party: 0, me: true, state: "signed", signedAgo: 3 * D + 2 * H - 4 },
      { name: "Úna Breathnach", email: "orders@knockmealfoods.example", party: 1, state: "viewed", viewedAgo: D + 3 * H }
    ] },
  { id: "env-bx10482", title: "BX-10482 retrieval authorisation", doc: "retrieval", status: "waiting", sentAgo: 70,
    message: "Thomas, Sinéad Walsh has signed for BX-10482. It needs your authorisation before Niall pulls it. Orla",
    signers: [
      { name: "Sinéad Walsh", email: "records@keanedalton.example", party: 1, state: "signed", viewedAgo: 66, signedAgo: 62 },
      { name: "Thomas Kiely", email: "thomas@cappoquinlogistics.example", party: 0, me: true, state: "waiting" }
    ] },
  { id: "env-cch", title: "Copper Coast Housing storage agreement", doc: "storage", status: "draft", editedAgo: 2 * D + 4 * H,
    message: "Majella, the storage agreement ahead of tomorrow's collection of 24 boxes. Orla countersigns for us. Thomas",
    signers: [
      { name: "Majella Power", email: "records@cchousing.example", party: 1, state: "waiting" },
      { name: "Orla Mulcahy", email: "orla@cappoquinlogistics.example", party: 0, state: "waiting" }
    ] },
  { id: "env-nda", title: "Comeragh Cold Store NDA", doc: "nda", status: "draft", editedAgo: 6 * D + 2 * H, signers: [] },
  { id: "env-deise", title: "Déise Engineering box intake receipt", doc: "intake", status: "signed", sentAgo: 5 * H,
    message: "Alan, the receipt for the 36 boxes we took in this morning. Orla",
    signers: [
      { name: "Orla Mulcahy", email: "orla@cappoquinlogistics.example", party: 0, state: "signed", signedAgo: 5 * H - 6 },
      { name: "Alan Cleary", email: "finance@deiseeng.example", party: 1, state: "signed", viewedAgo: 4 * H + 30, signedAgo: 4 * H }
    ] },
  { id: "env-driver", title: "Relief driver agreement, Tadhg Morrissey", doc: "relief-driver", status: "signed", sentAgo: 9 * D,
    message: "Tadhg, the relief driver agreement we talked about. Dermot will offer runs from the relief list. Thomas",
    signers: [
      { name: "Thomas Kiely", email: "thomas@cappoquinlogistics.example", party: 0, me: true, state: "signed", signedAgo: 9 * D - 10 },
      { name: "Tadhg Morrissey", email: "tadhg.morrissey@mail.example", party: 1, state: "signed", viewedAgo: 8 * D + 6 * H, signedAgo: 8 * D }
    ] },
  { id: "env-ardfinnan", title: "Ardfinnan Dairy warehouse SLA", doc: "warehouse-sla", status: "signed", sentAgo: 21 * D,
    message: "Michael, the warehouse SLA with the temperature records clause as discussed. Thomas",
    signers: [
      { name: "Michael Hogan", email: "distribution@ardfinnandairy.example", party: 1, state: "signed", viewedAgo: 20 * D + 4 * H, signedAgo: 19 * D + 2 * H },
      { name: "Thomas Kiely", email: "thomas@cappoquinlogistics.example", party: 0, me: true, state: "signed", signedAgo: 19 * D }
    ] },
  { id: "env-kerrigan", title: "Kerrigan Wholesale delivery site access", doc: "site-access", status: "signed", sentAgo: 30 * D,
    message: "Fiachra, the site access note for our deliveries to Naas. Dermot signs for us. Thomas",
    signers: [
      { name: "Fiachra Kerrigan", email: "goodsin@kerriganwholesale.example", party: 0, state: "signed", viewedAgo: 30 * D - 40, signedAgo: 29 * D + H },
      { name: "Dermot Flynn", email: "dermot@cappoquinlogistics.example", party: 1, state: "signed", signedAgo: 29 * D }
    ] },
  { id: "env-corran", title: "Corrán Retail rate card agreement", doc: "rate-card", status: "signed", sentAgo: 62 * D,
    message: "Rachel, the rate card agreement to March 2027. Schedule A is attached. Thomas",
    signers: [
      { name: "Thomas Kiely", email: "thomas@cappoquinlogistics.example", party: 0, me: true, state: "signed", signedAgo: 62 * D - 15 },
      { name: "Rachel Doyle", email: "logistics@corranretail.example", party: 1, state: "signed", viewedAgo: 61 * D, signedAgo: 60 * D + 3 * H }
    ] }
];
