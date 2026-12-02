/* Demo data and pure helpers for the Pulse prototype (Cappoquin Logistics). Fictional data only. */
import { derive } from "../ops/derive";
import { getOps } from "../ops/store";

/* Live operational totals, so counts shown by the template agree with the ops pages. */
const opsNow = () => derive(getOps());

const INK="var(--ink)", BODY="var(--body)", DIM="var(--dim)", FAINT="var(--faint)";
const LIME="var(--accent)", GREEN="var(--ok)", AMBER="var(--warn)", RED="var(--bad)", NEUTRAL="var(--neutral)";
const MONO="var(--mono)";

const ICONS = {
  navHome:"M12 3.2 3.6 9.1v10a1.5 1.5 0 0 0 1.5 1.5h13.8a1.5 1.5 0 0 0 1.5-1.5v-10L12 3.2Z M8.9 13.1h2l1-2.6 1.5 5 1.1-2.4h1.6",
  navAgents:"M12 2.4v2.3 M12 2.4a.9.9 0 1 0 0-.02 M8.2 6.5h7.6A2.2 2.2 0 0 1 18 8.7v5.1a2.2 2.2 0 0 1-2.2 2.2H8.2A2.2 2.2 0 0 1 6 13.8V8.7a2.2 2.2 0 0 1 2.2-2.2Z M9.9 10.6v1.4 M14.1 10.6v1.4 M6 10h-1.9 M18 10h1.9 M9.2 18.6h5.6 M9.2 21.2h5.6",
  navDash:"M4 5.6h7.2v5.1H4V5.6Z M13.6 5.6H20v8.6h-6.4V5.6Z M4 13.1h7.2v5.3H4v-5.3Z M13.6 16.6H20v1.8h-6.4v-1.8Z",
  navWork:"M9.4 4.4h5.2a1.4 1.4 0 0 1 1.4 1.4v1.1h2.4A1.6 1.6 0 0 1 20 8.5v9.1a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 17.6V8.5a1.6 1.6 0 0 1 1.6-1.6H8V5.8a1.4 1.4 0 0 1 1.4-1.4Z M8 6.9h8 M9.6 13.3l1.8 1.8 3.4-3.6",
  navRecords:"M12 3.6c3.9 0 7 1.1 7 2.5S15.9 8.6 12 8.6 5 7.5 5 6.1 8.1 3.6 12 3.6Z M5 6.1v5.7c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6.1 M5 11.8v5.7c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-5.7",
  navActivity:"M4.6 4.6h14.8A1.6 1.6 0 0 1 21 6.2v11.6a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 17.8V6.2a1.6 1.6 0 0 1 1.6-1.6Z M6 12.4h2.2l1.5-4.1 2.3 8 1.9-5.4 1.2 1.5H18",
  navAdmin:"M12 2.9 5 5.6v5.9c0 4 2.8 7.1 7 8.6 4.2-1.5 7-4.6 7-8.6V5.6L12 2.9Z M12 8.6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z M8.8 16.3a3.6 3.6 0 0 1 6.4 0",
  helios:"M21 11.5a8.4 8.4 0 0 1-9 8.4 9.9 9.9 0 0 1-4-.8L3 21l1.9-4.9A8.3 8.3 0 0 1 4 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z M8 12h1.6l1.2-2.6 1.6 5 1.4-2.4H16",
  inbox:"M3 13h4l1.5 3h7l1.5-3h4 M3 13l2.4-7A2 2 0 0 1 7.3 4.6h9.4a2 2 0 0 1 1.9 1.4L21 13v4.4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V13Z",
  work:"M6 4.6h12a1.6 1.6 0 0 1 1.6 1.6v12.2A1.6 1.6 0 0 1 18 20H6a1.6 1.6 0 0 1-1.6-1.6V6.2A1.6 1.6 0 0 1 6 4.6Z M8.4 10.4l1.9 1.9 3.9-3.9 M8.4 15.6h7.2",
  approvals:"M12 3.6 19.5 6v6.1c0 4-3.1 6.9-7.5 8.3-4.4-1.4-7.5-4.3-7.5-8.3V6L12 3.6Z M9.2 12.2l2 2 3.6-3.7",
  insights:"M4.5 19.5V13 M9.7 19.5V7.5 M14.9 19.5v-8 M20 19.5V5",
  people:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9",
  orgs:"M4.5 20V6.4A1.4 1.4 0 0 1 5.9 5h6.2a1.4 1.4 0 0 1 1.4 1.4V20 M13.5 10.5h4.6A1.4 1.4 0 0 1 19.5 12v8 M3 20h18 M7.5 8.5h2.5 M7.5 12h2.5 M7.5 15.5h2.5",
  teams:"M9 12a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 12Z M16.5 12.5a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z M2.6 19.6c.8-2.8 3.2-4.4 6.4-4.4s5.6 1.6 6.4 4.4 M17 15.4c2.2.4 3.7 1.8 4.3 4.2",
  locations:"M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z M12 12.8a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z",
  visits:"M8 4v3 M16 4v3 M4.5 9.5h15 M6.4 6h11.2A1.9 1.9 0 0 1 19.5 8v10a1.9 1.9 0 0 1-1.9 1.9H6.4A1.9 1.9 0 0 1 4.5 18V8A1.9 1.9 0 0 1 6.4 6Z M9 13.5l1.6 1.6 3.4-3.4",
  autos:"M18.5 8.5A5 5 0 0 0 8.9 7.3 3.8 3.8 0 0 0 6 14.6 M8 17.5l3.2 3.2 M11.2 20.7l3.2-3.2 M11.2 20.7V9.6",
  health:"M3 12.5h3.4l2-5 3 10 2.2-5H21",
  modules:"M6.6 4.4h10.8a2.2 2.2 0 0 1 2.2 2.2v10.8a2.2 2.2 0 0 1-2.2 2.2H6.6a2.2 2.2 0 0 1-2.2-2.2V6.6a2.2 2.2 0 0 1 2.2-2.2Z M4.4 9.6h15.2 M9.6 19.6V9.6",
  agents:"M8.5 3.6h7A2.4 2.4 0 0 1 17.9 6v5.6a2.4 2.4 0 0 1-2.4 2.4h-7A2.4 2.4 0 0 1 6.1 11.6V6a2.4 2.4 0 0 1 2.4-2.4Z M9.6 8.2h.01 M14.4 8.2h.01 M12 14v2.6 M7.6 20.4h8.8 M12 16.6c-2.4 0-4.4 1.7-4.4 3.8h8.8c0-2.1-2-3.8-4.4-3.8Z",
  dash:"M4.4 4.4h6v6h-6v-6Z M13.6 4.4h6v3.6h-6V4.4Z M13.6 11.6h6v8h-6v-8Z M4.4 14h6v5.6h-6V14Z",
  opsTruck:"M2.8 6.4h10.4v9.8H2.8V6.4Z M13.2 9.4h3.9l3.1 3.3v3.5h-7V9.4Z M7 18.6a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z M16.8 18.6a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z",
  opsRoute:"M6 19.4a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4Z M18 9a2.2 2.2 0 1 0 0-4.4A2.2 2.2 0 0 0 18 9Z M8.2 17.2h7.3a2.7 2.7 0 0 0 0-5.4h-7a2.7 2.7 0 0 1 0-5.4h7.3",
  opsTag:"M3.6 12.2V4.6a1 1 0 0 1 1-1h7.6l8.2 8.2a1.4 1.4 0 0 1 0 2l-6.6 6.6a1.4 1.4 0 0 1-2 0L3.6 12.2Z M8 8h.01",
  opsPod:"M6.4 3.6h8l4.2 4.2v11a1.6 1.6 0 0 1-1.6 1.6H6.4a1.6 1.6 0 0 1-1.6-1.6V5.2a1.6 1.6 0 0 1 1.6-1.6Z M14 3.8v4.4h4.4 M7.8 16.4c1.1-1.6 2-2.4 2.6-1.6.6.8.1 1.8 1.1 1.8s1.4-1.6 2.3-1.6c.6 0 .8.8 1.6.8",
  opsWarehouse:"M3 20V9l9-5.2L21 9v11 M6.8 20v-7.6h10.4V20 M6.8 15.2h10.4 M6.8 17.8h10.4",
  opsBox:"M4 7.4h16v3H4v-3Z M5.4 10.4h13.2v8.4a1.4 1.4 0 0 1-1.4 1.4H6.8a1.4 1.4 0 0 1-1.4-1.4v-8.4Z M10 13.6h4 M7 7.4 8.8 4h6.4L17 7.4",
  opsEuro:"M17.6 6.6a6.4 6.4 0 1 0 0 10.8 M4.4 10.4h9 M4.4 13.6h9",
  files:"M5 7.2a1.8 1.8 0 0 1 1.8-1.8h3l1.8 2.2h5.6A1.8 1.8 0 0 1 19 9.4v7.4a1.8 1.8 0 0 1-1.8 1.8H6.8A1.8 1.8 0 0 1 5 16.8V7.2Z",
  pulseLine:"M2.5 12.5h3.6l2.1-6.4 3.2 12.2 2.6-8.4 1.8 2.6h5.7",
  records:"M6.4 3.6h7.4l4.2 4.2v12.6H6.4V3.6Z M13.4 3.8v4.2h4.2 M9 12.4h6 M9 16h4",
  tree:"M4.5 6h5 M4.5 12h5 M4.5 18h5 M12.5 6h7 M12.5 12h7 M12.5 18h7",
  graph:"M7 7.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M17.6 10.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M9.4 21.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M8.6 6.4l7.6 2.6 M15.8 11.4l-5.6 5.2",
  bell:"M6 8.5a6 6 0 0 1 12 0c0 6.5 2.6 8.5 2.6 8.5H3.4S6 15 6 8.5Z M10.3 20.5a1.94 1.94 0 0 0 3.4 0",
  brief:"M3.5 17.5h17 M7 17.5a5 5 0 0 1 10 0 M12 5v2.6 M5.4 9.9l1.8 1.3 M18.6 9.9l-1.8 1.3 M9 20.5h6"
};

/* Ontology stays first and is never removed (PulseLogic enforces this too). */
const REC_SECTIONS = [
  {id:"ontology", label:"Ontology", blurb:"How every record connects: customers, jobs, dockets, boxes and the paths between them."},
  {id:"files", label:"Files", blurb:"Rate cards, dockets, PODs and service agreements, indexed where Helios can read them."},
  {id:"contacts", label:"Contacts", blurb:"Every person the business deals with: staff, customer contacts and drivers."},
  {id:"data", label:"Data", blurb:"Eureka, Navitas, Total Recall, Sage and email, read into one place, then each team's tables."}
];

const CONTACTS = [
  ["Thomas Kiely","CEO","thomas@cappoquinlogistics.example","Cappoquin Logistics","staff","var(--accent)"],
  ["Dermot Flynn","Transport manager","dermot@cappoquinlogistics.example","Cappoquin Logistics","staff","#9fb6d6"],
  ["Siobhán Power","Transport administrator","siobhan@cappoquinlogistics.example","Cappoquin Logistics","staff","#e6c78a"],
  ["Paul Hennessy","Warehouse manager","paul@cappoquinlogistics.example","Cappoquin Logistics","staff","#a8c8b4"],
  ["Orla Mulcahy","Records supervisor","orla@cappoquinlogistics.example","Cappoquin Logistics","staff","#c8b4f0"],
  ["Gráinne Murphy","Accounts","grainne@cappoquinlogistics.example","Cappoquin Logistics","staff","#d9b38c"],
  ["Úna Breathnach","Logistics coordinator","orders@knockmealfoods.example","Knockmeal Foods","customer","#9fb6d6"],
  ["Rachel Doyle","Inbound logistics","logistics@corranretail.example","Corrán Retail","customer","#a8c8b4"],
  ["Donal Kearney","Yard manager","yard@blackwateragri.example","Blackwater Agri","watch","#e6c78a"],
  ["Sinéad Walsh","Office manager","records@keanedalton.example","Keane Dalton Solicitors","customer","#c8b4f0"],
  ["Gemma Prendergast","Customer service","cs@lismorepaper.example","Lismore Paper","customer","#d9b38c"]
];

const FILE_TREE = [
  {type:"folder", id:"f-org", name:"Customers", depth:0},
  {type:"file", id:"fl-1", name:"Knockmeal Foods, rate card 2026.pdf", depth:1, parent:"f-org", indexed:true,
   path:"Customers / Knockmeal Foods", title:"Knockmeal Foods, rate card 2026",
   facts:[["TYPE","PDF · 3 pages"],["ADDED","8 Jan 2026"],["INDEXED","All 3 pages"],["OWNER","Dermot Flynn"]],
   body:["The agreed pallet rates for 2026 by zone, from Dungarvan local out to the far zone, with a minimum charge per job.",
     "Chilled loads and tail-lift deliveries are priced as supplements on top of the zone rate.",
     "The Pricing agent reads this card to suggest a price. A person still sets the price before it goes to billing."],
   links:[["Knockmeal Foods","org"],["Úna Breathnach","person"],["Pricing","area"]]},
  {type:"file", id:"fl-2", name:"Keane Dalton Solicitors, storage agreement.pdf", depth:1, parent:"f-org", indexed:true,
   path:"Customers / Keane Dalton Solicitors", title:"Keane Dalton Solicitors, storage agreement",
   facts:[["TYPE","PDF · 5 pages"],["ADDED","2 Feb 2021"],["INDEXED","All 5 pages"],["OWNER","Orla Mulcahy"]],
   body:["Document storage terms: standard retrieval next working day, urgent retrieval the same day for an agreed charge.",
     "Only named contacts at the firm can request or release a box. Every movement is logged in Total Recall.",
     "Box contents are described by the customer's own reference only. Cappoquin does not open or index the files inside."],
   links:[["Keane Dalton Solicitors","org"],["Sinéad Walsh","person"],["Document storage","area"]]},
  {type:"folder", id:"f-pod", name:"Dockets and POD", depth:0},
  {type:"file", id:"fl-3", name:"LP-60318, signed POD.pdf", depth:1, parent:"f-pod", indexed:true,
   path:"Dockets and POD / Lismore Paper", title:"LP-60318, signed POD",
   facts:[["TYPE","PDF · 2 pages"],["SCANNED","Three months ago"],["INDEXED","Both pages"],["OWNER","POD agent"]],
   body:["The scanned paper docket for five pallets delivered to Geraghty Print Finishers in Galway, signed on the day.",
     "The paper original is filed in the depot. This scan is a copy, matched to the job by its reference."],
   links:[["Lismore Paper","org"],["Proof of delivery","workflow"]]},
  {type:"file", id:"fl-4", name:"Docket template, two copies.pdf", depth:1, parent:"f-pod", indexed:false,
   path:"Dockets and POD / Templates", title:"Docket template, two copies",
   facts:[["TYPE","PDF · 1 page"],["ADDED","14 Mar 2025"],["INDEXED","Not indexed"],["OWNER","Transport office"]],
   body:["The layout the Docket agent fills for a dispatch pack: original, customer copy and return copy.",
     "Templates are stored but not indexed. The values on each docket come from the job in Eureka."],
   links:[["Dungarvan depot","location"],["Dispatch","area"]]},
  {type:"folder", id:"f-wh", name:"Warehousing", depth:0},
  {type:"file", id:"fl-5", name:"Chilled bay, temperature log.xlsx", depth:1, parent:"f-wh", indexed:true,
   path:"Warehousing / Chilled bay", title:"Chilled bay, temperature log",
   facts:[["TYPE","XLSX · 1 sheet"],["UPDATED","This morning"],["INDEXED","Yes"],["OWNER","Paul Hennessy"]],
   body:["Readings from the chilled bay, logged every two hours and read from Navitas.",
     "One reading this morning sat above the agreed range for a short spell. It is raised as WX-301 for the warehouse team to check."],
   links:[["Warehousing","area"],["Ger Cummins","person"]]},
  {type:"file", id:"fl-6", name:"Goods in checklist.pdf", depth:1, parent:"f-wh", indexed:false,
   path:"Warehousing / Procedures", title:"Goods in checklist",
   facts:[["TYPE","PDF · 2 pages"],["ADDED","3 Sep 2025"],["INDEXED","Not indexed"],["OWNER","Paul Hennessy"]],
   body:["The steps the warehouse team follow when a delivery arrives: count, check, label and put away in Navitas.",
     "Navitas stays the record of stock. Pulse reads it and raises a task when a count does not match."],
   links:[["Warehousing","area"],["Paul Hennessy","person"]]}
];

const ONTO_NODES = [
  ["Customer","entity",500,300,1,"Every account across transport, warehousing and storage, with its contacts and agreements."],
  ["Person","entity",300,190,1,"Staff, customer contacts and drivers in one entity, scoped by role."],
  ["Location","entity",700,190,1,"The Dungarvan depot, the warehouse bays, the records store and each delivery address."],
  ["Team","entity",250,430,1,"Transport, warehouse, records and accounts. The team scope on a grant resolves against them."],
  ["Job","entity",690,430,1,"A transport job from intake to dispatch, delivery, POD and billing. Read from Eureka."],
  ["Approval","entity",850,320,0,"Anything that needs a yes: an irregular price, a box release, a billing batch."],
  ["Invoice","ledger",390,95,0,"Billing readiness only. Sage stays the ledger."],
  ["Docket","ledger",620,95,0,"The paper docket and its signed POD. The physical copy stays the record."],
  ["Box","module",860,470,0,"A document storage box held in Total Recall, with its chain of custody."],
  ["File","entity",140,300,0,"Rate cards, agreements, scans. Indexed pages are what Helios can read."],
  ["contact at","predicate",395,240,0,"Person → Customer."],
  ["delivers to","predicate",605,240,0,"Customer → Location."],
  ["member of","predicate",360,370,0,"Person → Team."],
  ["booked for","predicate",600,370,0,"Job → Customer."],
  ["attached to","predicate",140,372,0,"File → anything."]
];

const ONTO_EDGES = [
  [500,300,300,190],[500,300,700,190],[500,300,250,430],[500,300,690,430],
  [500,300,850,320],[500,300,390,95],[500,300,620,95],[500,300,140,300],
  [300,190,250,430],[700,190,860,470],[690,430,850,320],[690,430,860,470],
  [300,190,140,300],[390,95,620,95]
];

const REC_TEMPLATES = [
  ["Field sheet","Records","Labelled fields in a grid: the default for a person, organisation or location.",
   "M5 5.5h14v13H5v-13Z M5 10h14 M12 10v8.5","grid"],
  ["Contact card","Records","A portrait, key fields and every linked record in one compact panel.",
   "M12 11.5a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z M5.5 19c.8-3 3.3-4.7 6.5-4.7s5.7 1.7 6.5 4.7","card"],
  ["Directory","Records","A sortable table of many records at once, built for lists.",
   "M4.5 6.5h15 M4.5 12h15 M4.5 17.5h15 M4.5 6.5h.01 M4.5 12h.01 M4.5 17.5h.01","rows"],
  ["Timeline","Case work","Ordered events with who did what and when. Good for a case or a claim.",
   "M12 3.5v17 M12 7.5h6 M12 13h-6 M12 18h6","timeline"],
  ["Kanban board","Case work","Cards in columns by status. For anything that moves through stages.",
   "M5 5h4.5v14H5V5Z M9.75 5h4.5v9h-4.5V5Z M14.5 5H19v6h-4.5V5Z","kanban"],
  ["Checklist","Case work","Ticked steps in order, with an owner and a due date on each.",
   "M5 6.5h2l1.4 1.4L11 5.5 M5 12.5h2l1.4 1.4 2.6-2.4 M5 18.5h2l1.4 1.4 2.6-2.4 M15 6.5h4 M15 12.5h4 M15 18.5h4","checklist"],
  ["Ledger","Finance","Rows and running totals. For anything with amounts and dates.",
   "M4 6h16 M4 12h16 M4 18h16 M9 3.5v17","ledger"],
  ["Invoice","Finance","Line items, totals and a status, built to be sent, not just stored.",
   "M7 3.5h10v17H7v-17Z M9.5 8h5 M9.5 11.5h5 M9.5 15h3","invoice"],
  ["Document","Notes","Long-form text with linked records pulled out down the side.",
   "M7 3.5h7l5 5v12H7v-17Z M14 3.7v5h5 M10 13h6 M10 16.5h4","document"],
  ["Gallery","Notes","A wall of images and files with a caption on each, for a site or a job.",
   "M4.5 6h6v6h-6V6Z M13.5 6h6v6h-6V6Z M4.5 14h6v4h-6v-4Z M13.5 14h6v4h-6v-4Z","gallery"],
  ["Map & locations","Ops","A pinboard of places, with the record's fields beside each pin.",
   "M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z M12 12.8a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z","map"],
  ["Schedule","Ops","A calendar of bookings against this record, with recurring rules.",
   "M8 4v3 M16 4v3 M4.5 9.5h15 M6.4 6h11.2A1.9 1.9 0 0 1 19.5 8v10a1.9 1.9 0 0 1-1.9 1.9H6.4A1.9 1.9 0 0 1 4.5 18V8A1.9 1.9 0 0 1 6.4 6Z","schedule"]
];
const REC_TEMPLATE_CATS = ["All","Records","Case work","Finance","Notes","Ops"];

/* ---- admin hub ---- */
/* ---- admin hub: 13 settings areas in five groups ---- */
const PEOPLE = [
  ["Thomas Kiely","CEO","thomas@cappoquinlogistics.example","Dungarvan depot","active","Admin","2 min ago"],
  ["Dermot Flynn","Transport manager","dermot@cappoquinlogistics.example","Dungarvan depot","active","Manager","4 min ago"],
  ["Siobhán Power","Transport administrator","siobhan@cappoquinlogistics.example","Dungarvan depot","active","Standard","11 min ago"],
  ["Paul Hennessy","Warehouse manager","paul@cappoquinlogistics.example","Warehouse","active","Manager","28 min ago"],
  ["Orla Mulcahy","Records supervisor","orla@cappoquinlogistics.example","Records store","active","Standard","52 min ago"],
  ["Sinéad Walsh","Office manager · Keane Dalton","records@keanedalton.example","Not set","external","External","Yesterday"]
];
const ROLE_LEVELS = ["Admin","Manager","Standard","External"];
const PERM_KEYS = [["view","View records"],["edit","Edit records"],["approve","Approve payments"]];
const GRANT_DEFS = [
  ["view","View records","Read anything in scope"],
  ["edit","Edit records","Create and change records"],
  ["approve","Approve decisions","Say yes to parked work"],
  ["pay","Release payments","Send money out"],
  ["export","Export data","Download and share out"],
  ["agents","Manage agents","Create and grant agents"],
  ["settings","Change settings","Modules, roles, integrations"],
  ["audit","Read the audit log","Every action, everyone"]
];
const ROLE_SCOPES = ["All records","Their location","Assigned only"];
const DEFAULT_PERMS = {Admin:{view:true,edit:true,approve:true}, Manager:{view:true,edit:true,approve:true},
  Standard:{view:true,edit:true,approve:false}, External:{view:true,edit:false,approve:false}};
const INTEGRATIONS = [
  {name:"Eureka", blurb:"In use today as the transport management system. With Pulse: approved intake drafts become Eureka jobs and dispatch reads routes back. Simulated in this demo.", tint:"#36577d", status:"simulated", statusKind:"ok",
   glyph:"M2.8 6.4h10.4v9.8H2.8V6.4Z M13.2 9.4h3.9l3.1 3.3v3.5h-7V9.4Z M7 18.6a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z M16.8 18.6a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z",
   lastSync:"Demo data", usage:"Transport jobs", auth:"Current system", scopes:["Read jobs","Create approved jobs"]},
  {name:"Email", blurb:"In use today for customer transport requests. With Pulse: the transport inbox is read and each request drafted as a job. No email is sent from this demo.", tint:"#172d50", status:"simulated", statusKind:"ok",
   glyph:"M4 7.2 12 13 20 7.2 M4 7.2v10.6h16V7.2 M4 7.2 8.5 4h7L20 7.2",
   lastSync:"Demo data", usage:"Transport inbox", auth:"Current system", scopes:["Read","Draft replies"]},
  {name:"Navitas", blurb:"In use today as the warehouse management system and the record of stock. With Pulse: goods in, goods out and exceptions are read and raised as tasks. Pulse does not write stock.", tint:"#4f7a5f", status:"simulated", statusKind:"ok",
   glyph:"M3 20V9l9-5.2L21 9v11 M6.8 20v-7.6h10.4V20 M6.8 15.2h10.4 M6.8 17.8h10.4",
   lastSync:"Demo data", usage:"Warehouse stock", auth:"System of record", scopes:["Read","Raise tasks"]},
  {name:"Total Recall", blurb:"In use today for document storage and box custody. With Pulse: requests and box movements are read so the team sees one queue. Releases stay in Total Recall.", tint:"#b89a53", status:"simulated", statusKind:"ok",
   glyph:"M4 7.5h16v12.5H4V7.5Z M3 4h18v3.5H3V4Z M9.5 11.5h5",
   lastSync:"Demo data", usage:"Storage boxes", auth:"System of record", scopes:["Read","Raise tasks"]},
  {name:"Sage", blurb:"In use today for accounts. With Pulse: jobs that are priced and have a POD are prepared as a posting batch for someone to approve.", tint:"#00d639", status:"simulated", statusKind:"ok",
   glyph:"M4 8 12 4.5 20 8 12 11.5 4 8Z M4 13 12 16.5 20 13 M4 18 12 21.5 20 18",
   lastSync:"Demo data", usage:"Billing batches", auth:"Current system", scopes:["Read","Prepare batch"]},
  {name:"Print queue", blurb:"Proposed. Pulse sends dispatch packs to the depot printer. A person confirms each pack printed; Pulse never marks it printed on its own.", tint:"#17212d", status:"simulated", statusKind:"ok",
   glyph:"M7 8V4h10v4 M5 8h14a1.5 1.5 0 0 1 1.5 1.5V16H17v4H7v-4H3.5V9.5A1.5 1.5 0 0 1 5 8Z M9 15h6",
   lastSync:"Demo data", usage:"Dispatch packs", auth:"Proposed", scopes:["Request print"]}
];

/* Background catalogue. Each entry is pure CSS so a tile is the real thing at
   thumbnail size, not a picture of it. */
const BG_DEFS = [
  {id:"bloom", name:"Bloom", cat:"Signature",
   css:"background:radial-gradient(60% 48% at 50% 34%, var(--accent-faint), transparent 72%), radial-gradient(44% 38% at 16% 84%, rgba(255,255,255,.05), transparent 70%)",
   thumb:"background:radial-gradient(62% 58% at 46% 34%, var(--accent-soft), transparent 74%), radial-gradient(50% 46% at 82% 84%, rgba(255,255,255,.08), transparent 72%), var(--surface-2)"},
  {id:"mist", name:"Mist", cat:"Signature",
   css:"background:radial-gradient(52% 44% at 24% 22%, rgba(255,255,255,.07), transparent 70%), radial-gradient(56% 46% at 80% 76%, rgba(255,255,255,.05), transparent 72%)",
   thumb:"background:radial-gradient(58% 52% at 24% 22%, rgba(255,255,255,.16), transparent 72%), radial-gradient(60% 54% at 82% 78%, rgba(255,255,255,.10), transparent 74%), var(--surface-2)"},
  {id:"grid", name:"Grid", cat:"Signature",
   css:"background-image:linear-gradient(var(--border) 1px, transparent 1px),linear-gradient(90deg, var(--border) 1px, transparent 1px);background-size:56px 56px;mask-image:radial-gradient(62% 56% at 50% 46%, #000, transparent 78%);-webkit-mask-image:radial-gradient(62% 56% at 50% 46%, #000, transparent 78%)",
   thumb:"background-color:var(--surface-2);background-image:linear-gradient(var(--border-strong) 1px, transparent 1px),linear-gradient(90deg, var(--border-strong) 1px, transparent 1px);background-size:14px 14px"},
  {id:"none", name:"None", cat:"Signature", css:"", thumb:"background:var(--surface-2)"},

  {id:"aurora", name:"Aurora", cat:"Gradient",
   css:"background:radial-gradient(70% 52% at 18% 8%, var(--bloom-a), transparent 66%), radial-gradient(64% 48% at 84% 22%, var(--bloom-b), transparent 68%), radial-gradient(70% 60% at 50% 104%, var(--bloom-c), transparent 70%);filter:blur(24px)",
   thumb:"background:radial-gradient(72% 60% at 16% 6%, var(--bloom-a), transparent 68%), radial-gradient(66% 54% at 86% 24%, var(--bloom-b), transparent 70%), radial-gradient(74% 66% at 50% 108%, var(--bloom-c), transparent 72%), var(--surface-2)"},
  {id:"horizon", name:"Horizon", cat:"Gradient",
   css:"background:linear-gradient(180deg, transparent 0%, var(--accent-faint) 58%, transparent 100%), radial-gradient(90% 40% at 50% 72%, var(--accent-soft), transparent 70%)",
   thumb:"background:linear-gradient(180deg, var(--surface-2) 0%, var(--accent-faint) 58%, var(--surface-2) 100%), radial-gradient(90% 44% at 50% 74%, var(--accent-soft), transparent 70%)"},
  {id:"dusk", name:"Dusk", cat:"Gradient",
   css:"background:linear-gradient(200deg, var(--bloom-c) -10%, transparent 46%), linear-gradient(20deg, var(--bloom-b) -10%, transparent 52%);opacity:.5",
   thumb:"background:linear-gradient(200deg, var(--bloom-c) -12%, transparent 48%), linear-gradient(20deg, var(--bloom-b) -12%, transparent 54%), var(--surface-2)"},
  {id:"ember", name:"Ember", cat:"Gradient",
   css:"background:radial-gradient(60% 70% at 84% 96%, var(--bloom-a), transparent 64%), radial-gradient(50% 60% at 10% 96%, var(--bloom-c), transparent 66%)",
   thumb:"background:radial-gradient(64% 76% at 84% 100%, var(--bloom-a), transparent 66%), radial-gradient(54% 66% at 8% 100%, var(--bloom-c), transparent 68%), var(--surface-2)"},

  {id:"mesh", name:"Mesh", cat:"Abstract",
   css:"background-image:radial-gradient(var(--border-strong) 1px, transparent 1px);background-size:22px 22px;mask-image:radial-gradient(70% 62% at 50% 46%, #000, transparent 76%);-webkit-mask-image:radial-gradient(70% 62% at 50% 46%, #000, transparent 76%)",
   thumb:"background-color:var(--surface-2);background-image:radial-gradient(var(--border-strong) 1px, transparent 1px);background-size:8px 8px"},
  {id:"contour", name:"Contour", cat:"Abstract",
   css:"background:repeating-radial-gradient(circle at 30% 110%, transparent 0 22px, var(--border) 22px 23px);mask-image:radial-gradient(80% 70% at 40% 80%, #000, transparent 78%);-webkit-mask-image:radial-gradient(80% 70% at 40% 80%, #000, transparent 78%)",
   thumb:"background:repeating-radial-gradient(circle at 26% 116%, var(--surface-2) 0 9px, var(--border-strong) 9px 10px)"},
  {id:"weave", name:"Weave", cat:"Abstract",
   css:"background:repeating-linear-gradient(48deg, transparent 0 16px, var(--border) 16px 17px), repeating-linear-gradient(-48deg, transparent 0 16px, var(--border) 16px 17px);opacity:.7",
   thumb:"background-color:var(--surface-2);background-image:repeating-linear-gradient(48deg, transparent 0 7px, var(--border-strong) 7px 8px), repeating-linear-gradient(-48deg, transparent 0 7px, var(--border-strong) 7px 8px)"},
  {id:"halo", name:"Halo", cat:"Abstract",
   css:"background:repeating-radial-gradient(circle at 50% 50%, transparent 0 46px, var(--accent-line) 46px 47px);mask-image:radial-gradient(60% 60% at 50% 50%, #000, transparent 72%);-webkit-mask-image:radial-gradient(60% 60% at 50% 50%, #000, transparent 72%)",
   thumb:"background:repeating-radial-gradient(circle at 50% 50%, var(--surface-2) 0 11px, var(--accent-line) 11px 12px)"},
  {id:"drift", name:"Drift", cat:"Abstract",
   css:"background:conic-gradient(from 210deg at 32% 38%, var(--bloom-b), transparent 38%), conic-gradient(from 20deg at 76% 70%, var(--bloom-a), transparent 34%);filter:blur(30px);opacity:.6",
   thumb:"background:conic-gradient(from 210deg at 32% 38%, var(--bloom-b), transparent 38%), conic-gradient(from 20deg at 76% 70%, var(--bloom-a), transparent 34%), var(--surface-2)"},
  {id:"scan", name:"Scanlines", cat:"Abstract",
   css:"background:repeating-linear-gradient(0deg, var(--border) 0 1px, transparent 1px 7px);mask-image:linear-gradient(180deg, #000, transparent 88%);-webkit-mask-image:linear-gradient(180deg, #000, transparent 88%)",
   thumb:"background-color:var(--surface-2);background-image:repeating-linear-gradient(0deg, var(--border-strong) 0 1px, transparent 1px 5px)"}
];

const THEMES = [
  {id:"dark", label:"Dark", group:"Dark", bg:"#0b0c0b", surface:"#1a1c19", ink:"#f2f3ef", accent:"#c8f04b"},
  {id:"indigo", label:"Indigo", group:"Dark", bg:"#0a0b13", surface:"#1a1b26", ink:"#f0f1fa", accent:"#8b93ff"},
  {id:"slate", label:"Slate", group:"Dark", bg:"#100e0c", surface:"#211c17", ink:"#f4f0ea", accent:"#e8a14a"},
  {id:"plum", label:"Plum", group:"Dark", bg:"#100a10", surface:"#20151f", ink:"#f6eef4", accent:"#f077b0"},
  {id:"ember", label:"Ember", group:"Dark", bg:"#0b0b0b", surface:"#1c1714", ink:"#f7f3ef", accent:"#f4561a"},
  {id:"harbour", label:"Harbour", group:"Dark", bg:"#0b0e10", surface:"#13171a", ink:"#f3f5f4", accent:"#5ee79a"},
  {id:"cargo", label:"Cargo", group:"Dark", bg:"#0a0a0a", surface:"#1a1c1a", ink:"#f2f5f2", accent:"#4ade80"},
  {id:"ocean", label:"Ocean", group:"Dark", bg:"#080e12", surface:"#141f25", ink:"#eaf4f8", accent:"#4fd4d0"},
  {id:"graphite", label:"Graphite", group:"Dark", bg:"#111112", surface:"#212124", ink:"#f4f4f5", accent:"#f4f4f5"},
  {id:"light", label:"Cappoquin", group:"Light", bg:"#f7f8fa", surface:"#ffffff", ink:"#17212d", accent:"#172d50"},
  {id:"warm", label:"Warm paper", group:"Light", bg:"#faf5ec", surface:"#fffdf9", ink:"#2a2016", accent:"#c9683f"},
  {id:"mist", label:"Mist", group:"Light", bg:"#eef1f4", surface:"#ffffff", ink:"#141e20", accent:"#0e9f6e"},
  {id:"sand", label:"Sand", group:"Light", bg:"#f6f1e6", surface:"#fffdf7", ink:"#221d12", accent:"#7d5fd6"}
];

const ADMIN_ICONS = {
  people:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9",
  teams:"M9 12a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 12Z M16.5 12.5a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z M2.6 19.6c.8-2.8 3.2-4.4 6.4-4.4s5.6 1.6 6.4 4.4 M17 15.4c2.2.4 3.7 1.8 4.3 4.2",
  structure:"M4.5 20V6.4A1.4 1.4 0 0 1 5.9 5h6.2a1.4 1.4 0 0 1 1.4 1.4V20 M13.5 10.5h4.6A1.4 1.4 0 0 1 19.5 12v8 M3 20h18 M7.5 8.5h2.5 M7.5 12h2.5",
  shield:"M12 3.6 19.5 6v6.1c0 4-3.1 6.9-7.5 8.3-4.4-1.4-7.5-4.3-7.5-8.3V6L12 3.6Z M9.2 12.2l2 2 3.6-3.7",
  agent:"M2 12h4l2.5-6 3.5 12 3-8 2 2h5",
  flow:"M18.5 8.5A5 5 0 0 0 8.9 7.3 3.8 3.8 0 0 0 6 14.6 M8 17.5l3.2 3.2 M11.2 20.7l3.2-3.2 M11.2 20.7V9.6",
  plug:"M9 3.5v5 M15 3.5v5 M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0v-3Z M12 17v3.5",
  modules:"M6.6 4.4h10.8a2.2 2.2 0 0 1 2.2 2.2v10.8a2.2 2.2 0 0 1-2.2 2.2H6.6a2.2 2.2 0 0 1-2.2-2.2V6.6a2.2 2.2 0 0 1 2.2-2.2Z M4.4 9.6h15.2 M9.6 19.6V9.6",
  health:"M3 12.5h3.4l2-5 3 10 2.2-5H21",
  lock:"M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5Z M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3",
  audit:"M8 3.5h8l3.5 3.5v13a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5h2Z M9 12h6 M9 16h4",
  brand:"M12 3.5 14.6 9l6.4.6-4.8 4.2 1.4 6.2-5.6-3.3-5.6 3.3 1.4-6.2L3 9.6 9.4 9 12 3.5Z",
  bell:"M6 8.5a6 6 0 0 1 12 0c0 6.5 2.6 8.5 2.6 8.5H3.4S6 15 6 8.5Z M10.3 20.5a1.94 1.94 0 0 0 3.4 0",
  data:"M4.5 7.5c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3-3.4 3-7.5 3-7.5-1.3-7.5-3Z M4.5 7.5v9c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-9 M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"
};

const ADMIN_CARDS = [
  {id:"people", group:"ORGANISATION", title:"People & access", icon:"people", tint:"#6ad0f0",
   blurb:"Invite, suspend and offboard the people who use Pulse.",
   tags:["31 people","4 teams","3 sites"], badge:"2 waiting", badgeKind:"warn",
   footer:"Last login checked 4 minutes ago", action:"Review 2 invites",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Add, invite or remove employees","",""],["Create teams and departments","4 teams"],["Assign managers","4 reporting lines"],
     ["Set locations","Depot · Warehouse · Records store"],["Suspend accounts","none suspended"],["View last login","31 people tracked"]]},
  {id:"teams", group:"ORGANISATION", title:"Roles & permissions", icon:"shield", tint:"var(--accent)",
   blurb:"Permission templates, and exactly what each person can reach.",
   tags:["4 roles","64 permissions","3 scopes"],
   heroLabel:"THE QUESTION THIS ANSWERS", heroAction:"Show me what someone can access",
   heroText:"Pick a person and see every record, action and export they can reach, resolved through their grants, not guessed from the menus.",
   footer:"Preview Pulse as another user", action:"Open preview",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Create permission templates","4 in use"],["View, edit, export and delete access","per permission"],
     ["Restrict by team, location or record owner","3 scopes"],["Set approval limits","prices above rate card"],["Preview Pulse as another user",""]]},
  {id:"structure", group:"ORGANISATION", title:"Company structure", icon:"structure", tint:"#f0c04b",
   blurb:"Who reports to whom, where they work and when.",
   tags:["3 locations","Europe/Dublin","EUR"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Company details","Cappoquin Logistics & Document Storage"],["Divisions","3"],["Teams","4"],["Locations","3"],
     ["Reporting lines","4"],["Working hours","06:00 to 18:00, Mon to Fri"],["Holidays","Irish public holidays"],
     ["Default currency and timezone","EUR · Europe/Dublin"]]},

  {id:"agents", group:"CONTROL", title:"Agents & AI controls", icon:"agent", tint:"var(--accent)",
   blurb:"What agents may read, what they may do, and where they must stop.",
   tags:["5 agents","Every write needs a yes","Simulated"],
   heroLabel:"GLOBAL CONTROL", heroAction:"Pause every agent",
   heroText:"One switch stops every agent immediately. Anything mid-run finishes its current step and then holds.",
   footer:"Write and external tools always need a yes", action:"Review limits",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Create approved agent roles","7 approved"],["Control which data agents can read","by permission"],
     ["Control which actions agents can take","read · write · external"],["Set approval requirements","all write tools", true],
     ["Set spending and usage limits","No cap set"],["Manage agent memory and retention","90 days"]]},
  {id:"wf", group:"CONTROL", title:"Workflow controls", icon:"flow", tint:"#9d8cf5",
   blurb:"The guardrails for anything that runs on its own.",
   tags:["Managers only","2 approval rules","Retry twice"],
   footer:"Recurring runs live in Work, on the Calendar", action:"Open Work",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Who can create workflows","Managers only"],["Maximum autonomy","proposes, never sends", true],
     ["Approval rules","2 configured"],["Failure handling","retry twice, then notify"],
     ["Usage limits","500 runs/day"],["Global pause","all workflows", true],["Default notification settings","inbox only"]]},
  {id:"notif", group:"CONTROL", title:"Notifications", icon:"bell", tint:"#f0994b",
   blurb:"Which events reach people, on which channel, and when not to.",
   tags:["Inbox","Email","Quiet 20:00 to 06:00"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Which events trigger notifications","14 of 21 events"],["Email","", true],["WhatsApp","", false],
     ["Mobile push","", false],["In-app","", true],["Escalation rules","after 4 hours unread"],
     ["Quiet hours","20:00 to 06:00"],["Daily and weekly summaries","07:00 daily"]]},

  {id:"integrations", group:"SYSTEMS", title:"Integrations", icon:"plug", tint:"#6ad0f0",
   blurb:"The systems Cappoquin already runs, and what Pulse would read from or prepare for each.",
   tags:["6 systems","All simulated","No live connection"],
   footer:"Demo data only. Nothing here reaches a live system.", action:"Open integrations",
   listLabel:"CONNECTIONS",
   rows:[["Eureka","current TMS · read, create approved jobs"],["Email","current · read inbox, draft replies"],["Navitas","system of record · read only"],["Total Recall","system of record · read only"],
     ["Sage","current · prepare batches for approval"],["Print queue","proposed · request print"]]},
  {id:"modules", group:"SYSTEMS", title:"Modules & configuration", icon:"modules", tint:"#f0c04b",
   blurb:"Turn modules on, and make Pulse speak the business's own words.",
   tags:["3 installed","Operations module","2 renamed terms"],
   heroLabel:"TERMINOLOGY", heroAction:"Edit terminology",
   heroText:"Organisation reads as Customer, and Task reads as Job, everywhere in the interface, including what Helios says back to you.",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Enable or disable modules","3 installed"],["Rename business terminology","2 overridden"],
     ["Create custom fields","9 fields"],["Configure statuses","6 sets"],["Edit record types","7 types"],
     ["Set required information","per record type"],["Manage form layouts","4 layouts"]]},
  {id:"health", group:"SYSTEMS", title:"Data health", icon:"health", tint:"#e2705c",
   blurb:"What Pulse found in the data, and the fix for each.",
   tags:["7 issue types","96 records affected"], badge:"3 fixes ready", badgeKind:"warn",
   footer:"Last scanned 12 minutes ago", action:"Fix 3 automatically",
   listLabel:"ISSUES FOUND",
   trend:[141,132,124,118,109,101,96],
   bySeverity:[["High","38",RED],["Medium","37",AMBER],["Low","21",DIM]],
   issues:[["Duplicate delivery addresses","24","high","Same site saved twice with different spellings","Fix automatically"],
     ["Missing Eircodes","13","high","Delivery addresses with no Eircode","Fix automatically"],
     ["Customer references not matched","15","medium","Portal bookings with no Eureka job yet","Review"],
     ["Out-of-date contacts","22","medium","Not used in over 18 months","Review"],
     ["Accounts with no owner","1","high","Copper Coast Housing has no account manager","Assign"],
     ["Unmatched POD scans","9","low","Scans waiting for a job reference","Review"],
     ["Records needing review","12","low","Flagged by an agent as inconsistent","Review"]],
   rows:[]},

  {id:"security", group:"GOVERNANCE", title:"Security", icon:"lock", tint:"#8fa6ff",
   blurb:"Sign-in, sessions, devices and the keys that reach the API.",
   tags:["SSO on","2FA enforced","3 API keys"], badge:"2 advisories", badgeKind:"warn",
   footer:"2 security recommendations open", action:"Review",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Single sign-on","Microsoft 365", true],["Two-factor authentication","enforced", true],
     ["Login policies","30-day session"],["Active sessions","29"],["Approved devices","27"],
     ["IP restrictions","off", false],["Security alerts","on", true],["API keys","3 active"],
     ["Data retention rules","7 years"]]},
  {id:"audit", group:"GOVERNANCE", title:"Audit log", icon:"audit", tint:"#9d8cf5",
   blurb:"A locked history of who changed what. Searchable, exportable, never editable.",
   tags:["Append-only","7-year retention"],
   footer:"Nobody can edit or delete entries", action:"Export",
   listLabel:"WHAT IS RECORDED",
   rows:[["Permission changes","12 this month"],["Employee access","64"],["Data exports","4"],
     ["Integration changes","6"],["Agent actions","1,380"],["Deleted records","3"],["Admin changes","27"]]},
  {id:"datamgmt", group:"GOVERNANCE", title:"Data management", icon:"data", tint:"#5fe0a8",
   blurb:"Import, export, restore and, carefully, delete.",
   tags:["Backup 02:00","30-day restore"],
   footer:"Last backup completed 02:00 today", action:"Run backup",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Import data","CSV, Eureka, Navitas, Total Recall"],["Export data","full or per module"],["Backup status","healthy · 02:00 daily"],
     ["Restore previous versions","30 days available"],["Merge records","24 candidates"],
     ["Data retention","7 years"],["Delete company data","requires two admins"]]},

  {id:"brand", group:"EXPERIENCE", title:"Branding", icon:"brand", tint:"var(--accent)",
   blurb:"Logo, accent colour, templates and how agents appear.",
   tags:["Navy accent","2 templates"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Company logo","cappoquin-logo.svg"],["Pulse accent colour","#172D50"],
     ["Email templates","3"],["Document templates","2"],["Agent appearance","12 faces · 6 shells"],
     ["Customer-facing portal branding","on", true]]},
  {id:"appearance", group:"EXPERIENCE", title:"Appearance & themes", icon:"brand", tint:"#6ad0f0",
   blurb:"Pick a light or dark theme for how Pulse looks to you.",
   tags:["8 themes","4 dark","4 light"],
   listLabel:"THEMES", rows:[]}
];

/* How each Settings row is changed, keyed by the row's label in ADMIN_CARDS.
   A list = pick one from a menu (include the row's current value). "text" = type it in.
   A row with no entry here is shown as a fact and can't be edited. Re-skin with the rows. */
const ADMIN_CHOICES = {
  "Set approval limits": ["prices above rate card", "prices 10% above rate card", "every manual price"],
  "Company details": "text",
  "Working hours": "text",
  "Holidays": ["Irish public holidays", "UK bank holidays", "No holidays set"],
  "Default currency and timezone": ["EUR · Europe/Dublin", "GBP · Europe/London", "USD · America/New_York"],
  "Set spending and usage limits": ["No cap set", "Monthly cap"],
  "Manage agent memory and retention": ["30 days", "90 days", "1 year", "Until deleted"],
  "Who can create workflows": ["Admins only", "Managers only", "Everyone"],
  "Failure handling": ["retry once, then notify", "retry twice, then notify", "notify at once"],
  "Usage limits": ["100 runs/day", "500 runs/day", "2,000 runs/day"],
  "Default notification settings": ["inbox only", "inbox and email"],
  "Escalation rules": ["after 1 hour unread", "after 4 hours unread", "after 1 day unread", "never"],
  "Quiet hours": ["18:00 to 08:00", "20:00 to 06:00", "22:00 to 06:00", "off"],
  "Daily and weekly summaries": ["07:00 daily", "08:00 daily", "Mondays 08:00", "off"],
  "Login policies": ["8-hour session", "7-day session", "30-day session", "90-day session"],
  "Data retention rules": ["1 year", "3 years", "7 years", "10 years"],
  "Data retention": ["1 year", "3 years", "7 years", "10 years"],
  "Export data": ["full or per module", "full only", "admins only"],
  "Pulse accent colour": "text"
};

const ADMIN_GROUPS = [
  ["ORGANISATION", "repeat(3,1fr)"],
  ["CONTROL", "repeat(3,1fr)"],
  ["SYSTEMS", "repeat(3,1fr)"],
  ["GOVERNANCE", "repeat(3,1fr)"],
  ["EXPERIENCE", "repeat(3,1fr)"]
];

/* ---- activity feeds ---- */
const SRC_TINT = {Email:"#36577d", Pulse:"var(--accent)", Sage:"#4f9a6a", Eureka:"#36577d", Navitas:"#4f7a5f",
  "Total Recall":"#b89a53", Portal:"#5b6b82", Agent:"var(--accent)"};
const SRC_ABBR = {Email:"EM", Pulse:"PL", Sage:"SG", Eureka:"EU", Navitas:"NV", "Total Recall":"TR", Portal:"PT", Agent:"AI"};

const DATA_EVENTS = [
  ["Transport request received","Three pallets for Cork, read from the transport inbox and drafted as a job.","orders@knockmealfoods.example","Knockmeal Foods","Email","completed"],
  ["Job created in Eureka","Approved intake draft written as a Eureka job (simulated).","Job Intake agent","Corrán Retail","Eureka","completed"],
  ["Portal booking matched","A booking from the customer portal matched to an existing job reference.","Portal","Corrán Retail","Portal","completed"],
  ["Goods in recorded","Twelve pallets counted in and put away, read from Navitas.","Navitas","Knockmeal Foods","Navitas","completed"],
  ["Box request logged","Urgent retrieval for box BX-10482, read from Total Recall.","Total Recall","Keane Dalton Solicitors","Total Recall","completed"],
  ["POD scan matched","Signed docket scanned and matched to its delivered job.","POD agent","Lismore Paper","Pulse","completed"],
  ["Weights requested","Request for missing weights drafted for the customer, not sent.","Job Intake agent","Blackwater Agri","Email","completed"],
  ["Billing batch prepared","Priced jobs with a POD gathered into a Sage batch for approval (simulated).","Gráinne Murphy","Finance","Sage","completed"]
];

const PEOPLE_EVENTS = [
  ["Siobhán approved a job","Intake draft for Knockmeal Foods checked and approved.","Siobhán Power","Knockmeal Foods","Pulse","completed"],
  ["Dermot released a route","Route R07 released for tomorrow's run.","Dermot Flynn","Dungarvan depot","Pulse","completed"],
  ["Thomas set a price","Delivered job priced at €145 from the pricing queue.","Thomas Kiely","Helvick Marine","Pulse","completed"],
  ["Paul assigned an exception","Chilled bay reading handed to Ger Cummins to check.","Paul Hennessy","Warehouse","Pulse","completed"],
  ["Orla assigned a retrieval","Box BX-10482 retrieval given to Niall Coffey.","Orla Mulcahy","Keane Dalton Solicitors","Pulse","completed"],
  ["Gráinne reviewed billing","Ready to bill list checked before the Sage batch.","Gráinne Murphy","Finance","Pulse","completed"],
  ["Irregular price held","A price above the rate card sent up for a second look.","Dermot Flynn","Tallow Timber","Pulse","awaiting"],
  ["Box release waiting","Release of BX-10482 waiting on your yes.","Orla Mulcahy","Keane Dalton Solicitors","Pulse","awaiting"]
];

const AI_EVENTS = [
  ["Job Intake agent read the inbox","New transport requests drafted as jobs, one held for a missing weight.","Job Intake agent","Transport","Agent","working"],
  ["Docket agent prepared packs","Dispatch packs prepared for tomorrow's routes, waiting to print.","Docket agent","Dispatch","Agent","working"],
  ["Pricing agent suggested prices","Delivered jobs matched to their rate cards for a person to confirm.","Pricing agent","Pricing","Agent","working"],
  ["POD agent matched scans","Scanned dockets matched to their delivered jobs.","POD agent","Proof of delivery","Agent","working"],
  ["Agent paused for approval","Billing batch prepared, needs your yes before it goes to Sage.","Pricing agent","Finance","Agent","awaiting"],
  ["Operations briefing written","This morning's brief across transport, warehousing and storage.","Operations Briefing agent","Thomas Kiely","Agent","completed"]
];

const STREAM_DEFS = [
  {id:"data", title:"New data", sub:"Information entering Pulse", pool:DATA_EVENTS, every:3200,
   tint:"#6ad0f0", icon:"M4.5 7.5c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3-3.4 3-7.5 3-7.5-1.3-7.5-3Z M4.5 7.5v9c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-9 M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"},
  {id:"people", title:"Employee activity", sub:"Decisions people made", pool:PEOPLE_EVENTS, every:6400,
   tint:"#f0c04b", icon:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9"},
  {id:"ai", title:"AI activity", sub:"Agents at work", pool:AI_EVENTS, every:4600,
   tint:"var(--accent)", icon:"M2 12h4l2.5-6 3.5 12 3-8 2 2h5"}
];

/* The side rail. Order is locked (PulseLogic puts it back): Home, Briefing, then the Dashboards
   group (Overview, one dashboard per ASPECT_DEFS area, then any added with Add dashboard), then
   the Workspace group (Agents, Approvals, Records, Work, Activity). Re-skin the labels, icons and
   the two group titles here. Records and Work nest their own tabs from REC_SECTIONS and WORK_SECTIONS. */
const NAV = [
  {label:"Home", icon:"helios", page:"Home"},
  {label:"Briefing", icon:"brief", page:"Brief"},
  {section:"Dashboards"},
  {label:"Overview", icon:"navDash", page:"Dashboard"},
  {section:"Workspace"},
  {label:"Agents", icon:"navAgents", page:"Agents"},
  {label:"Approvals", icon:"approvals", page:"Approvals"},
  {label:"Records", icon:"navRecords", page:"Records"},
  {label:"Work", icon:"navWork", page:"Work"},
  {label:"Activity", icon:"pulseLine", page:"Activity", live:true}
];

/* The signed-in owner: the rail card and the top bar read this. While they are
   Away, delegate takes their approvals. */
const OWNER = {name:"Thomas Kiely", initials:"TK", role:"CEO", org:"Cappoquin Logistics", delegate:"Dermot Flynn"};

/* The top-bar island and its Today card.
   needs: what only the owner can do, most important first. key = an ITEMS key, so acting
   here clears the inbox item (and the Approvals entry when approval is set). subject names
   the record in short, for the line that confirms what was done.
   raised = minutes ago. due = {in: minutes from now} or {day: days from today, at: "HH:MM"};
   with no deadline give stat instead, the one number that matters.
   act: done = handled with that label, ask = a question for Helios, open = a page.
   busy shows while a done action runs. critical items still reach the owner in Focus or Away.
   updates: for your information. They never badge the island.
   arrival: one live update the island shows once, delay seconds after the app opens. */
/* `by` on a need is the AGENT_DEFS id of the agent that raised it: its face shows on the item. */
const NOTIFY = {
  needs: [
    {key:"retrieval", by:"briefing", subject:"BX-10482", title:"Authorise the BX-10482 release", meta:"Keane Dalton asked through the Total Recall portal. Niall Coffey can pull it now.",
     tone:"accent", raised:68, due:{in:150}, dueLabel:"Due",
     act:{label:"Authorise and assign Niall", done:"Release authorised", busy:"Assigning Niall Coffey"}, approval:"a2",
     open:{page:"Storage", extra:{opsUi:{storageTab:"requests", requestId:"RQ-2291", boxId:null}}, label:"Open in Document storage"}},
    {key:"temp", by:"briefing", subject:"WX-301", title:"Assign the C2 temperature reading", meta:"Chilled bay C2 ran above 5 °C overnight. Ger Cummins is on the chilled floor.",
     tone:"warn", raised:300, stat:{n:"42", u:"min above"},
     act:{label:"Assign Ger", done:"Assigned to Ger"},
     open:{page:"Warehousing", extra:{opsUi:{whTab:"exceptions", whFocus:"WX-301"}}, label:"Open in Warehousing"}},
    {key:"drivers", by:"docket", subject:"R13 and R20", title:"Put drivers on R13 and R20", meta:"Tomorrow's Nenagh and Clonmel runs have a vehicle but no driver.",
     tone:"warn", raised:95, due:{day:1, at:"05:30"}, dueLabel:"First departure",
     act:{label:"Show me", ask:"What's holding up tomorrow's dispatch?"},
     open:{page:"Dispatch", label:"Open Dispatch"}},
    {key:"pricing", by:"pricing", subject:"HM-2207", title:"Price today's irregular loads", meta:"Helvick HM-2207 is first. Comparable jobs suggest about €145.",
     tone:"accent", raised:150, stat:{get n(){ return String(opsNow().pricing.queue.length); }, u:"to price"},
     act:{label:"Show me", ask:"Which jobs need pricing?"},
     open:{page:"Pricing", extra:{opsUi:{pricingTab:"queue"}}, label:"Open Pricing"}}
  ],
  updates: [
    {id:"u-dermot", who:"Dermot Flynn", person:"dermot", text:"moved two Kildare drops onto R07 so the Naas van runs full", ago:46,
     open:{page:"Dispatch"}},
    {id:"u-helios", who:"Helios", text:"matched Corrán's docket for CR-77412 to the API job. No duplicate made.", ago:120,
     ask:"Which jobs came in by API today?"},
    {id:"u-brief", who:"Operations Briefing", text:"posted your morning brief. Three things need you.", at:"07:00",
     open:{page:"Brief"}}
  ],
  arrival: {id:"u-paul", who:"Paul Hennessy", person:"paul", text:"Faythe's short delivery is counted: two pallets short on FH-ASN-1207.",
    delay:40, open:{page:"Warehousing", extra:{opsUi:{whTab:"exceptions", whFocus:"WX-302"}}}}
};

/* Top-bar presence: who is working today. who = a CAL_PEOPLE key (calendarData.js),
   seen = minutes since they were last active in Pulse, where = where they are today.
   Each person's next commitment comes from the calendar seed. */
const TEAM_TODAY = [
  {who:"dermot", role:"Transport manager", where:"Dispatch office", seen:3},
  {who:"siobhan", role:"Transport admin", where:"Transport office", seen:11},
  {who:"paul", role:"Warehouse manager", where:"Warehouse floor", seen:28},
  {who:"orla", role:"Records supervisor", where:"Records store", seen:52},
  {who:"grainne", role:"Accounts", where:"Accounts office", seen:140}
];

/* Real places for the maps, as [lat, lng]. Re-skin per client.
   places: where each location sits (the names in LOCATIONS and the Operations legend).
   sites: this week's jobs per location, [name, lat, lng, van]; van = a van is on its way there now. */
const GEO = {
  places: {
    "Dungarvan depot": [52.0885, -7.6235]
  },
  sites: {
    "Dungarvan depot": [
      ["Kerrigan Wholesale, Naas", 53.2159, -6.6669, true],
      ["Newbridge drops (R07)", 53.1819, -6.7967],
      ["Ringaskiddy, Co. Cork", 51.8285, -8.3220, true],
      ["Shannon, Co. Clare", 52.7038, -8.8642],
      ["Geraghty Print Finishers, Galway", 53.2707, -9.0568],
      ["Athlone, Co. Westmeath", 53.4239, -7.9407, true],
      ["Clonmel, Co. Tipperary", 52.3550, -7.7039],
      ["Waterford city", 52.2593, -7.1101, true],
      ["Dublin, Ballymount", 53.3155, -6.3600]
    ]
  }
};

/* Inbox items follow the real InboxItem shape: what happened, why it matters, what I can do. */
const ITEMS = {
  retrieval:{kind:"Approval", importance:"high", icon:ICONS.approvals, age:"1h",
    title:"Release BX-10482 to Keane Dalton",
    why:"Urgent retrieval through the Total Recall portal. Releasing a legal client's box needs an authorised person.",
    detail:"Sinéad Walsh asked for box BX-10482 for a client meeting. The box is in Store 2, Aisle K, Bay 14. Authorising assigns Niall Coffey to pull it and puts it on the R21 local run. Total Recall stays the record of every movement (simulated in this demo).",
    actionLabel:"Authorise release", secondaryLabel:"Call Sinéad first", group:"Approvals",
    fields:[{k:"System",v:"Total Recall"},{k:"Requested by",v:"Sinéad Walsh, Keane Dalton"},{k:"Box",v:"BX-10482"},{k:"Request",v:"RQ-2291"}],
    history:[{when:"Today",text:"Requested through the Total Recall portal"},{when:"Today",text:"Routed to Thomas Kiely: legal client release"}]},
  temp:{kind:"Alert", importance:"high", icon:ICONS.health, age:"5h",
    title:"Chilled bay C2 ran above 5 °C overnight",
    why:"Probe C2-3 read above limit for 42 minutes. Ardfinnan's chilled pallets are in that bay.",
    detail:"Navitas raised the reading. Nobody owns it yet. Assigning it puts it on Ger Cummins's list in Warehousing; Pulse does not move or hold stock on its own.",
    actionLabel:"Assign Ger Cummins", secondaryLabel:"Open readings", group:"Alerts",
    fields:[{k:"System",v:"Navitas"},{k:"Exception",v:"WX-301"},{k:"Bay",v:"Chilled C2"},{k:"Above limit",v:"42 minutes"}],
    history:[{when:"Overnight",text:"Navitas temperature alert"},{when:"07:00",text:"In the morning briefing"}]},
  drivers:{kind:"Task", importance:"high", icon:ICONS.opsRoute, age:"2h",
    title:"R13 and R20 have no driver for tomorrow",
    why:"Both runs have a vehicle and jobs but no driver, so their jobs cannot be marked ready.",
    detail:"Dermot plans drivers in Dispatch. The Docket agent prepares the packs either way but will not mark a run ready without a driver.",
    actionLabel:"Open Dispatch", secondaryLabel:"Ask Dermot", group:"Work",
    fields:[{k:"Runs",v:"R13 Nenagh, R20 Clonmel"},{k:"Departs",v:"Tomorrow from 05:30"},{k:"Owner",v:"Dermot Flynn"}],
    history:[{when:"Today",text:"Flagged by the Docket agent"}]},
  pricing:{kind:"Task", importance:"normal", icon:ICONS.opsTag, age:"3h",
    title:"Irregular loads waiting for a price",
    why:"Delivered jobs with extra pieces or odd sizes need a price before they can be invoiced.",
    detail:"Each one sits in the Pricing queue with comparable past jobs. A suggestion is only a suggestion: nothing is saved until you set the price.",
    actionLabel:"Open the queue", secondaryLabel:"Later", group:"Work",
    fields:[{k:"First",v:"Helvick HM-2207"},{k:"Suggested",v:"About €145"},{k:"System",v:"Eureka (simulated)"}],
    history:[{when:"Today",text:"Queued by the Pricing agent"}]}
};
const ORDER = ["retrieval","temp","drivers","pricing"];

/* Answers Helios gives when the ops store has nothing specific (src/ops/answers.ts answers first). */
const ANSWERS = {
  chase:{tool:"email_draft", effect:"write", confirm:true,
    confirmSummary:"Prepare one email to Blackwater Agri Supplies asking for the weight of each of the six pallets for Friday's Athlone delivery.",
    text:"Drafted, not sent. Sending to a customer waits for your yes, and in this demo nothing leaves Pulse: the email is simulated.",
    actions:[["Confirm",1],["Edit draft",0]]},
  sync:{tool:"connections", effect:"read",
    text:"Every connection is current in this demo: Eureka, email, Navitas, Total Recall, Sage and the print queue. These are simulated connections; Pulse reads from and prepares work for the systems Cappoquin already runs.",
    actions:[["Open Settings",1]]},
  fallback:{tool:"search", effect:"read",
    text:"I can answer from transport jobs, dispatch, pricing, PODs, the warehouse, document storage and billing. Try a customer reference, a run like R07, a box number or a customer name.",
    actions:[["What's holding up tomorrow's dispatch?",0],["Which jobs need pricing?",0]]}
};

// Turns a plain-English filter name into a full dashboard area — the "primitive
// vibe-coding" bit: no real backend, just a seeded generator so the same phrase
// always produces the same numbers, with direction and vocabulary nudged by
// keywords in the text (expansion/growth trends up, risk/issue trends down, a
// region/cost/people/ops/customer word picks which metrics show).
function synthesizeCustomArea(name){
  const trimmed = (name || "").trim();
  if (!trimmed) return null;
  let seed = 0;
  for (let i = 0; i < trimmed.length; i++) seed = (seed * 31 + trimmed.charCodeAt(i)) >>> 0;
  const rnd = (n) => (((seed >>> (n % 24)) ^ (seed << ((n * 7) % 13))) >>> 0) % 997 / 997;
  const low = trimmed.toLowerCase();
  const has = (...words) => words.some(w => low.indexOf(w) > -1);
  const growth = has("expansion","growth","launch","scale","pilot","new site","open","opening","grow");
  const risk = has("risk","issue","delay","problem","complaint","fault","incident","churn","decline");
  const dir = risk ? -1 : (growth ? 1 : (rnd(2) > 0.45 ? 1 : -1));

  let vocab = "generic";
  if (has("scotland","ireland","wales","england","region","dublin","belfast","cork","galway","london","glasgow","edinburgh"))
    vocab = "region";
  else if (has("cost","spend","budget","saving","margin")) vocab = "cost";
  else if (has("staff","hiring","team","recruit","headcount")) vocab = "people";
  else if (has("supplier","stock","inventory","warehouse","fleet")) vocab = "ops";
  else if (has("customer","client","retention","account")) vocab = "customer";

  const V = {
    region:   {labels:["New enquiries","Jobs booked","Pallets moved","Site coverage"], unit:"JOBS, 30 DAYS"},
    cost:     {labels:["Jobs per van","Empty runs","Pallets per run","Vans out"], unit:"RUNS, 30 DAYS"},
    people:   {labels:["Headcount","Open roles","Time to hire","Retention"], unit:"PEOPLE"},
    ops:      {labels:["Stock cover","Lead time","Stockouts","Reorders raised"], unit:"DAYS"},
    customer: {labels:["Active accounts","Repeat rate","Churn","NPS"], unit:"ACCOUNTS"},
    generic:  {labels:["Volume","Rate","Cost","Coverage"], unit:"ACTIVITY, 30 DAYS"}
  }[vocab];

  const months = ["Sep","Oct","Nov","Dec","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug"];
  let v0 = 40 + Math.floor(rnd(1) * 220);
  const chart = months.map((m, i) => {
    v0 = Math.max(8, Math.round(v0 * (1 + dir * (0.03 + rnd(i + 3) * 0.07))));
    return [m, v0, String(v0)];
  });
  const metrics = V.labels.map((label, i) => {
    const val = 20 + Math.floor(rnd(i + 5) * 400);
    const pct = 2 + Math.round(rnd(i + 9) * 18);
    const up = dir > 0 ? rnd(i + 12) > 0.25 : rnd(i + 12) > 0.7;
    const bars = [0,1,2,3,4,5,6,7,8].map(k => 0.3 + rnd(i * 3 + k) * 0.7);
    return [label, i === 1 ? pct + "%" : String(val), (up ? "+" : "\u2212") + pct + (i === 1 ? "pt" : "%"), up ? "up" : "down", "vs last month", bars];
  });
  const capName = trimmed.replace(/\b\w/g, c => c.toUpperCase());
  const split = [
    [capName + ": direct", String(Math.round(v0 * 0.5)), "48%", 1],
    ["Existing pipeline", String(Math.round(v0 * 0.3)), "31%", 0],
    ["Everything else", String(Math.round(v0 * 0.2)), "21%", 0]
  ];
  const table = [1,2,3].map(w => [capName + ", week " + w, String(20 + Math.floor(rnd(20 + w) * 200)),
    (dir > 0 ? "+" : "\u2212") + (3 + Math.floor(rnd(23 + w) * 14)) + "%", "Auto-tagged from records mentioning \u201c" + low + "\u201d"]);
  table.push(["Everything else", String(20 + Math.floor(rnd(30) * 200)), "0%", "Baseline"]);
  return {
    id: trimmed, label: capName, color: "var(--accent)", owner: "CUSTOM DASHBOARD",
    description: "Built from \u201c" + trimmed + "\u201d in plain words, out of the records Pulse already reads. Rename it to tighten it up.",
    kind: "columns", chartTitle: capName + " over time", chartUnit: V.unit,
    chart, splitTitle: "Where \u201c" + low + "\u201d shows up", split,
    tableCols: ["Item","Value","Change","Note"], table,
    metrics, legend: [capName, "Pipeline", "Other"]
  };
}

function pickAnswer(q){
  const s = q.toLowerCase();
  if (/sync|integration|connect|eureka|navitas|total recall|sage/.test(s)) return ANSWERS.sync;
  if (/chase|email|draft|send|reply/.test(s)) return ANSWERS.chase;
  return ANSWERS.fallback;
}

const ORGS = [
  ["Knockmeal Foods","Customer","Nothing overdue","none","active"],
  ["Corrán Retail","Customer","Nothing overdue","none","active"],
  ["Lismore Paper","Customer","Nothing overdue","none","active"],
  ["Blackwater Agri","Customer","Nothing overdue","none","watch"],
  ["Keane Dalton Solicitors","Customer","Nothing overdue","none","active"],
  ["Helvick Marine","Customer","Nothing overdue","none","active"]
];
const TEAMS = [
  ["Transport","4 members","Dermot Flynn","ops:job:update"],
  ["Warehouse","6 members","Paul Hennessy","ops:warehouse:task"],
  ["Records","3 members","Orla Mulcahy","ops:storage:task"],
  ["Management","2 members","Thomas Kiely","all core permissions"]
];
const LOCATIONS = [
  ["Dungarvan depot","Dungarvan, Co. Waterford","Transport","active"],
  ["Warehouse","Dungarvan, Co. Waterford","Navitas","active"],
  ["Records store","Dungarvan, Co. Waterford","Total Recall","active"]
];

const AGENT_DEFS = [
  {id:"evening", name:"Evening run", shape:"rim-capsule", tint:"#1b2430", state:"working", group:true,
   members:["intake","docket","pricing"], role:"Job Intake, Docket and Pricing getting tomorrow's run and today's billing ready",
   when:"17:42", preview:"docket: two runs still waiting on a confirmed print.",
   thread:[
     {kind:"stamp", text:"Today 17:30"},
     {kind:"routine", text:"Ran routine", routine:"Evening run"},
     {kind:"agent", from:"intake", text:"every email that came in since lunch is either booked in Eureka or waiting on a person. the Blackwater job to Athlone has no weights, so it stays a draft."},
     {kind:"agent", from:"docket", text:"customer copies and return copies are prepared for every run that needs them. nine packs are confirmed printed; the rest are prepared or sitting in the print queue."},
     {kind:"agent", from:"pricing", text:"today's irregular loads are queued for Thomas with comparable jobs beside each one. the Helvick load with the outboard engine is first."},
     {kind:"user", text:"what's blocking R13 and R20"},
     {kind:"agent", from:"docket", text:"neither has a driver yet. the packs can be prepared, but i won't mark either run ready until Dermot puts a driver on it."}
   ]},
  {id:"briefing", name:"Operations Briefing", shape:"crown-pebble", tint:"#191c1f", state:"complete", role:"Reads transport, warehouse and document storage every morning and tells Thomas what needs him",
   when:"07:02", preview:"tomorrow's run, one chilled reading and an urgent retrieval.",
   thread:[
     {kind:"stamp", text:"Today 07:00"},
     {kind:"routine", text:"Ran routine", routine:"Morning operations briefing"},
     {kind:"agent", text:"morning briefing:", lines:[
       {k:"Transport", v:"tomorrow's run is planned; jobs without a run or a printed docket are listed in Dispatch"},
       {k:"Warehouse", v:"chilled bay C2 read above limit twice overnight (WX-301)"},
       {k:"Storage", v:"BX-10482 retrieval for Keane Dalton due by 15:00"}]},
     {kind:"agent", text:"three things need you today: the irregular loads waiting for a price, the C2 temperature reading and a driver for two runs. everything else is moving."},
     {kind:"user", text:"who has the C2 reading"},
     {kind:"agent", text:"nobody yet. Ger Cummins is on the chilled floor this morning; assigning it is one press in Warehousing, Exceptions."}
   ]},
  {id:"intake", name:"Job Intake", shape:"low-dome", tint:"#2b1b1e", state:"working", role:"Reads customer emails and dockets, builds the job for review and never guesses a weight",
   when:"16:58", preview:"CL-4821 drafted: 3 pallets, 1,200 kg, Naas.",
   thread:[
     {kind:"stamp", text:"Today 16:52"},
     {kind:"agent", text:"Knockmeal Foods sent CL-4821 for tomorrow: three pallets at 400 kg each to Kerrigan Wholesale, Naas. the docket is attached and it matches the email. the delivery date is read from \"tomorrow\", so i've marked it as inferred."},
     {kind:"agent", text:"it's a draft until someone approves it. approval creates the job, submits it to Eureka and puts it in tomorrow's dispatch queue."},
     {kind:"user", text:"what about the blackwater one"},
     {kind:"agent", text:"six pallets to Athlone on Friday with no weights anywhere in the email or the attachment. i won't put a number on it; a reply asking for weights is drafted and waits for you."}
   ]},
  {id:"docket", name:"Docket", shape:"control-cube", tint:"#16241f", state:"thinking", role:"Prepares customer docket copies and dispatch packs and tracks every print to confirmed",
   when:"17:20", preview:"R07 pack prepared. waiting on a confirmed print.",
   thread:[
     {kind:"stamp", text:"Today 17:20"},
     {kind:"agent", text:"R07 Kildare has the two Knockmeal jobs on it. each needs its own docket in two copies plus a return copy for the POD. the pack is prepared."},
     {kind:"agent", text:"i can send packs to the print queue, but a run only counts as ready when someone confirms the pages are in the tray. i won't mark a pack printed on my own."}
   ]},
  {id:"pricing", name:"Pricing", shape:"executive-capsule", tint:"#2a2118", state:"waiting", role:"Lines up irregular loads with comparable past jobs so Thomas can price them in seconds",
   when:"17:35", preview:"Helvick HM-2207 first: comparables say about €145.",
   thread:[
     {kind:"stamp", text:"Today 17:35"},
     {kind:"agent", text:"today's irregular loads are queued. first is Helvick Marine HM-2207: two pallets and a crated outboard engine to Newbridge, 940 kg."},
     {kind:"agent", text:"five comparable jobs priced between €138 and €155. that suggests about €145. it's a suggestion, not a tariff: nothing is saved until you say a price."},
     {kind:"user", text:"and the regular ones"},
     {kind:"agent", text:"customers on an agreed rate are grouped in Batch review. you can approve them at the agreed rate in one go; anything irregular stays in the queue for you."}
   ]},
  {id:"pod", name:"POD", shape:"shield", tint:"#241b2e", state:"complete", role:"Matches returned signed dockets to jobs, files them and prepares the customer reply",
   when:"16:10", preview:"three scans to check. two need a person.",
   thread:[
     {kind:"stamp", text:"Today 16:10"},
     {kind:"agent", text:"three returned dockets were scanned this afternoon. each one matches its job on reference and pallet count; they're ready for someone to check and attach."},
     {kind:"agent", text:"two need a person: one has a signature but no printed name, one was signed for one pallet fewer than we sent. i've flagged both and attached neither."},
     {kind:"user", text:"find the geraghty pod from september"},
     {kind:"agent", text:"LP-60318, Lismore Paper to Geraghty Print Finishers in Galway, signed by Maura Geraghty. it's in the archive with the scan attached."}
   ]}
];

/* The KPI row. Values are read live from the operations store, so Home, Metrics and the
   operational pages always show the same count. No revenue, margin or savings figures. */
const KPI_DEFS = {
  jobs:{label:"Jobs in today's run", get value(){ return opsNow().dayRun.toLocaleString("en-IE"); }, delta:"today", dir:"up", hint:"Eureka", hero:true},
  ready:{label:"Ready for dispatch", get value(){ return String(opsNow().transport.readyJobs.length); }, get delta(){ return "of " + opsNow().transport.tomorrowJobs.length; }, dir:"up", hint:"tomorrow"},
  unpriced:{label:"Delivered, not priced", get value(){ return String(opsNow().pricing.unpriced.length); }, delta:"to price", dir:"down", hint:"pricing queue"},
  pods:{label:"PODs awaiting", get value(){ return String(opsNow().pod.awaiting.length); }, delta:"open", dir:"down", hint:"paper dockets"},
  billing:{label:"Ready to bill", get value(){ return String(opsNow().finance.readyToInvoice.length); }, delta:"jobs", dir:"up", hint:"priced with POD"},
  space:{label:"Warehouse space used", get value(){ const w = opsNow().warehouse; return Math.round(w.used / w.capacity * 100) + "%"; }, delta:"Navitas", dir:"up", hint:"pallet spaces"},
  whopen:{label:"Warehouse exceptions", get value(){ return String(opsNow().warehouse.open.length); }, delta:"open", dir:"down", hint:"Navitas"},
  requests:{label:"Storage requests open", get value(){ return String(opsNow().storage.openRequests.length); }, delta:"open", dir:"up", hint:"Total Recall"}
};

const ASPECT_DEFS = [
  {id:"transport", label:"Deliveries", color:"var(--accent)", owner:"DERMOT FLYNN", description:"Jobs booked, delivered and on time across the daily run.",
   kind:"columns", chartTitle:"Jobs delivered by month", chartUnit:"JOBS",
   chart:[["Jan",10420,"10.4k"],["Feb",10180,"10.2k"],["Mar",11040,"11.0k"],["Apr",10760,"10.8k"],["May",11280,"11.3k"],["Jun",11120,"11.1k"],["Jul",10940,"10.9k"],["Aug",10610,"10.6k"],["Sep",11360,"11.4k"],["Oct",11520,"11.5k"],["Nov",11480,"11.5k"],["Dec",7390,"7.4k"]],
   splitTitle:"How the jobs came in",
   split:[["Email","4,970","43%",1],["Customer portal","3,560","31%",0],["API","2,180","19%",0],["Phone","770","7%",0]],
   tableCols:["Customer","Jobs","Change","Account owner"],
   table:[["Corrán Retail","2,140","+6.2%","Dermot Flynn"],["Knockmeal Foods","1,380","+3.1%","Siobhán Power"],["Lismore Paper","920","-2.4%","Aisling Ryan"],["Copper Coast Beverages","760","+8.8%","Siobhán Power"]],
   metrics:[["Jobs delivered","11,480","+0.4%","up","30 days",[.5,.55,.52,.6,.58,.62,.6,.66,.7]],
     ["On-time delivery","96.4%","+0.6pt","up","30 days",[.6,.62,.6,.64,.66,.65,.68,.7,.72]],
     ["Pallets moved","23,910","+1.2%","up","30 days",[.5,.52,.56,.54,.6,.62,.6,.66,.68]],
     ["Failed first attempts","38","-6","up","30 days",[.7,.66,.62,.6,.56,.52,.5,.46,.42]]]},
  {id:"intake", label:"Job intake", color:"#9fb6d6", owner:"SIOBHÁN POWER", description:"Customer requests, from the inbox to an approved job in Eureka.",
   kind:"funnel", funnel:[["Requests received","4,970","",4970],["Drafted by Pulse","4,890","98% of requests",4890],["Approved by the team","4,810","98% of drafts",4810],["Created in Eureka","4,810","all approved",4810]], chartTitle:"Requests to Eureka jobs", chartUnit:"REQUESTS",
   chart:[["Jan",4510,"4.5k"],["Feb",4420,"4.4k"],["Mar",4790,"4.8k"],["Apr",4660,"4.7k"],["May",4880,"4.9k"],["Jun",4830,"4.8k"],["Jul",4760,"4.8k"],["Aug",4600,"4.6k"],["Sep",4920,"4.9k"],["Oct",5010,"5.0k"],["Nov",4970,"5.0k"],["Dec",3210,"3.2k"]],
   splitTitle:"Why a draft was held",
   split:[["Missing weight","41","38%",1],["Address unclear","29","27%",0],["Possible duplicate","22","20%",0],["Date not given","16","15%",0]],
   tableCols:["Customer","Requests","Held","Usual reason"],
   table:[["Blackwater Agri","310","14","Missing weight"],["Tallow Timber","220","9","Address unclear"],["Faythe Home & Garden","480","7","Possible duplicate"],["McGrath Hardware","190","5","Date not given"]],
   metrics:[["Requests received","4,970","+0.8%","up","30 days",[.5,.52,.55,.6,.58,.62,.64,.66,.7]],
     ["Drafted without edits","91%","+2pt","up","30 days",[.6,.62,.64,.66,.68,.7,.72,.74,.76]],
     ["Time to approve","14 min","-3 min","up","median",[.7,.66,.64,.6,.56,.54,.5,.48,.44]],
     ["Held for the customer","108","+9","down","30 days",[.4,.42,.46,.44,.5,.52,.56,.6,.64]]]},
  {id:"warehousing", label:"Warehouse throughput", color:"#a8c8b4", owner:"PAUL HENNESSY", description:"Goods in, goods out and space, read from Navitas.",
   kind:"stacked", legend:["Goods in","Goods out","Returns"], stacked:[["Jan",[1320,1280,60]],["Feb",[1290,1260,54]],["Mar",[1410,1370,66]],["Apr",[1380,1350,58]],["May",[1450,1420,61]],["Jun",[1430,1400,57]],["Jul",[1400,1390,52]],["Aug",[1360,1330,49]],["Sep",[1470,1440,63]],["Oct",[1510,1480,68]],["Nov",[1540,1500,71]],["Dec",[980,960,44]]],
   chart:[["Jan",2660,"2,660"],["Feb",2604,"2,604"],["Mar",2846,"2,846"],["Apr",2788,"2,788"],["May",2931,"2,931"],["Jun",2887,"2,887"],["Jul",2842,"2,842"],["Aug",2739,"2,739"],["Sep",2973,"2,973"],["Oct",3058,"3,058"],["Nov",3111,"3,111"],["Dec",1984,"1,984"]],
   splitTitle:"Pallets in store by zone",
   split:[["Ambient racking","1,640","64%",1],["Bulk floor","560","22%",0],["Chilled bay","240","9%",0],["Quarantine","120","5%",0]],
   tableCols:["Customer","Pallets in store","Change","Lines picked"],
   table:[["Knockmeal Foods","820","+4.2%","3,410"],["Faythe Home & Garden","610","+11.6%","2,280"],["Decies Packaging","440","-1.8%","960"],["Copper Coast Beverages","380","+2.4%","1,720"]],
   metrics:[["Pallets received","1,540","+2.0%","up","30 days",[.5,.54,.56,.6,.58,.62,.66,.68,.7]],
     ["Orders dispatched","1,500","+2.7%","up","30 days",[.5,.52,.56,.58,.6,.62,.64,.68,.7]],
     ["Pick accuracy","99.6%","+0.1pt","up","30 days",[.7,.72,.72,.74,.74,.76,.76,.78,.78]],
     ["Open exceptions","4","+1","down","Navitas",[.3,.34,.3,.36,.4,.38,.42,.46,.5]]]},
  {id:"storage", label:"Box movements", color:"#d4c08f", owner:"ORLA MULCAHY", description:"Boxes held, retrievals and collections, read from Total Recall.",
   kind:"rows", rows:[["Keane Dalton Solicitors","96 retrievals",96],["Suirside Accountants","64 retrievals",64],["Copper Coast Housing","51 retrievals",51],["Déise Engineering","28 retrievals",28],["Lismore Paper","12 retrievals",12]], chartTitle:"Box movements by month", chartUnit:"BOXES",
   chart:[["Jan",410,"410"],["Feb",392,"392"],["Mar",446,"446"],["Apr",428,"428"],["May",452,"452"],["Jun",437,"437"],["Jul",401,"401"],["Aug",384,"384"],["Sep",468,"468"],["Oct",489,"489"],["Nov",476,"476"],["Dec",318,"318"]],
   splitTitle:"What the requests were",
   split:[["Retrieval","251","53%",1],["Return to store","142","30%",0],["New boxes in","61","13%",0],["Destruction review","22","4%",0]],
   tableCols:["Customer","Boxes held","Change","Requests"],
   table:[["Keane Dalton Solicitors","4,820","+1.4%","96"],["Suirside Accountants","3,160","+0.9%","64"],["Copper Coast Housing","2,740","+2.2%","51"],["Déise Engineering","1,180","+0.3%","28"]],
   metrics:[["Retrievals","251","+4.6%","up","30 days",[.5,.52,.56,.54,.6,.62,.6,.66,.7]],
     ["Same-day urgent","100%","0pt","up","30 days",[.8,.8,.8,.8,.8,.8,.8,.8,.8]],
     ["Boxes received","61","+12","up","30 days",[.3,.36,.4,.38,.46,.5,.54,.58,.62]],
     ["Returns waiting","14","-3","up","to re-shelve",[.7,.66,.62,.6,.56,.52,.5,.46,.42]]]},
  {id:"pod", label:"POD returns", color:"#b7a6d9", owner:"AISLING RYAN", description:"Signed dockets back from drivers, matched to their jobs.",
   kind:"area", chartTitle:"PODs matched by month", chartUnit:"PODS",
   chart:[["Jan",3980,"3,980"],["Feb",3890,"3,890"],["Mar",4210,"4,210"],["Apr",4120,"4,120"],["May",4310,"4,310"],["Jun",4260,"4,260"],["Jul",4180,"4,180"],["Aug",4050,"4,050"],["Sep",4350,"4,350"],["Oct",4410,"4,410"],["Nov",4390,"4,390"],["Dec",2830,"2,830"]],
   splitTitle:"How long PODs took to come back",
   split:[["Same day","2,980","68%",1],["Next day","1,050","24%",0],["2 to 5 days","300","7%",0],["Longer","60","1%",0]],
   tableCols:["Customer","Dockets","Back in 48h","Open"],
   table:[["Corrán Retail","1,510","97%","6"],["Knockmeal Foods","890","95%","4"],["Lismore Paper","610","92%","5"],["Blackwater Agri","280","88%","3"]],
   metrics:[["PODs matched","4,390","-0.5%","up","30 days",[.5,.55,.52,.6,.58,.62,.6,.64,.66]],
     ["Back within 48 hours","92%","+1pt","up","30 days",[.6,.62,.6,.64,.64,.66,.68,.68,.7]],
     ["Awaiting over 3 days","27","+5","down","needs a chase",[.3,.32,.36,.34,.4,.44,.46,.5,.56]],
     ["Short or damaged notes","11","-2","up","30 days",[.6,.58,.56,.52,.5,.48,.46,.44,.4]]]},
  {id:"billing", label:"Billing readiness", color:"#e0b48a", owner:"GRÁINNE MURPHY", description:"Delivered jobs with a price and a POD, ready for Sage.",
   kind:"dots", target:120, targetLabel:"Target: 120 jobs or fewer waiting on a price at month end", chartTitle:"Jobs waiting on a price at month end", chartUnit:"JOBS",
   chart:[["Jan",210,"210"],["Feb",188,"188"],["Mar",176,"176"],["Apr",194,"194"],["May",168,"168"],["Jun",159,"159"],["Jul",171,"171"],["Aug",162,"162"],["Sep",148,"148"],["Oct",141,"141"],["Nov",152,"152"],["Dec",164,"164"]],
   splitTitle:"What is holding billing",
   split:[["No price yet","164","58%",1],["POD not back","81","29%",0],["Irregular price held","24","8%",0],["Reference query","13","5%",0]],
   tableCols:["Customer","Waiting","Main reason","Oldest"],
   table:[["Helvick Marine","22","No price yet","4 days"],["Tallow Timber","18","Irregular price held","6 days"],["Blackwater Agri","15","POD not back","5 days"],["Ring Bay Seafoods","11","No price yet","3 days"]],
   metrics:[["Waiting on a price","164","+12","down","delivered jobs",[.4,.42,.4,.46,.5,.48,.54,.58,.62]],
     ["Waiting on a POD","81","+6","down","priced jobs",[.4,.44,.42,.46,.5,.52,.54,.58,.6]],
     ["Batches approved","9","+2","up","30 days",[.4,.44,.5,.5,.56,.6,.62,.66,.7]],
     ["Priced on the day","64%","+5pt","up","of deliveries",[.5,.52,.54,.56,.58,.6,.62,.64,.66]]]}
];

/* Metrics: what each area's day-by-day activity grid counts, and about how many a
   day, keyed by ASPECT_DEFS id. A new area without an entry counts "records". */
const ASPECT_ACTIVITY = {
  transport:{grid:"Jobs delivered", unit:"jobs", week:"Jobs by weekday", rate:528},
  intake:{grid:"Requests drafted", unit:"requests", week:"Requests by weekday", rate:236},
  warehousing:{grid:"Pallets received", unit:"pallets", week:"Pallets by weekday", rate:72},
  storage:{grid:"Box movements", unit:"boxes", week:"Box movements by weekday", rate:22},
  pod:{grid:"PODs matched", unit:"PODs", week:"PODs by weekday", rate:208},
  billing:{grid:"Jobs priced", unit:"jobs", week:"Jobs priced by weekday", rate:190}
};

/* Add dashboard: one-tap ideas, named the way the owner talks. Each becomes a live dashboard
   built by synthesizeCustomArea. Re-skin per client. */
const DASHBOARD_IDEAS = ["Chilled loads", "Corrán Retail deliveries", "Galway and the west", "Tail-lift jobs", "Urgent box retrievals"];

const FILTER_GROUPS = [
  {title:"AREA", items:["Deliveries","Job intake","Warehouse throughput","Box movements","POD returns","Billing readiness"]},
  {title:"SPINE", items:["Location","Team","Person","Customer","Route"]},
  {title:"TIME", items:["This week","This month","This quarter","Year to date"]}
];

const OPS_DEFS = [
  {id:"o1", name:"Morning operations brief", kind:"report", owner:"Operations Briefing agent", ownerKind:"agent", initials:"OB",
   trigger:"Weekdays, 06:30", triggerKind:"schedule", next:"Tomorrow", last:"Delivered 06:31", status:"healthy", rate:100, on:true,
   what:"Reads transport, warehousing and document storage overnight and writes Thomas one page on what needs him.",
   why:"The morning started with phone calls to three departments to find out where things stood.",
   steps:[["Trigger","Every weekday at 06:30"],["Find","Overnight changes in Eureka, Navitas and Total Recall"],["Check","Drop anything already handled"],["Draft","Write the brief with links to each record"],["Update","Post it to Briefing and Home"]],
   runs:[["Today 06:30","24s","ok","1 brief","€0.02"],["Yesterday 06:30","21s","ok","1 brief","€0.02"],["Mon 06:30","26s","ok","1 brief","€0.02"]]},
  {id:"o2", name:"Transport inbox intake", kind:"automation", owner:"Job Intake agent", ownerKind:"agent", initials:"JI",
   trigger:"New email to transport", triggerKind:"event", next:"Event-based", last:"Drafts waiting for review", status:"approval", rate:98, on:true,
   what:"Reads each customer email and attachment, drafts the job with every field it found, and holds anything it could not read for a person.",
   why:"Every request was typed from email into Eureka by hand, field by field.",
   steps:[["Trigger","A customer emails the transport inbox"],["Find","Customer, collection, delivery, pallets, weight, date"],["Check","Flag missing weights and possible duplicates"],["Draft","Prepare the job for Eureka"],["Approval","Transport team approves the draft","gate"],["Update","Create the job in Eureka (simulated)","external"]],
   runs:[["Today 09:12","8s","ok","1 draft","€0.01"],["Today 08:47","7s","ok","1 draft","€0.01"],["Today 08:31","9s","ok","1 held for weight","€0.01"]]},
  {id:"o3", name:"Dispatch packs for tomorrow", kind:"routine", owner:"Docket agent", ownerKind:"agent", initials:"DK",
   trigger:"Daily, 15:30", triggerKind:"schedule", next:"15:30", last:"Packs prepared", status:"healthy", rate:100, on:true,
   what:"Builds each route's dispatch pack: dockets in stop order with the right number of copies, ready to print.",
   why:"Dockets were printed job by job and sorted into route order on the dispatch desk.",
   steps:[["Trigger","Every day at 15:30"],["Find","Tomorrow's jobs that need a paper docket"],["Check","Copies each customer needs"],["Draft","Prepare the pack in stop order"],["Approval","Dispatcher requests the print and confirms it printed","gate"]],
   runs:[["Yesterday 15:30","41s","ok","14 packs","€0.03"],["Mon 15:30","38s","ok","13 packs","€0.03"]]},
  {id:"o4", name:"Price suggestions for delivered jobs", kind:"routine", owner:"Pricing agent", ownerKind:"agent", initials:"PR",
   trigger:"Daily, 17:00", triggerKind:"schedule", next:"17:00", last:"Suggestions ready", status:"healthy", rate:100, on:true,
   what:"Matches each delivered job to the customer's rate card or comparable jobs and lines it up for a person to price.",
   why:"Pricing was done from memory at the end of the week, one job at a time.",
   steps:[["Trigger","Every day at 17:00"],["Find","Delivered jobs with no price"],["Check","Customer rate card, then comparable jobs"],["Draft","Suggest a price and show the working"],["Approval","A person sets every price","gate"]],
   runs:[["Yesterday 17:00","33s","ok","Suggestions ready","€0.02"],["Mon 17:00","29s","ok","Suggestions ready","€0.02"]]},
  {id:"o5", name:"POD matching", kind:"automation", owner:"POD agent", ownerKind:"agent", initials:"PD",
   trigger:"Scan arrives", triggerKind:"event", next:"Event-based", last:"Scans matched", status:"healthy", rate:99, on:true,
   what:"Reads each scanned docket, matches it to its job by reference and flags anything short, damaged or unsigned.",
   why:"Finding a POD meant searching a scanner folder by date.",
   steps:[["Trigger","A signed docket is scanned"],["Find","The job by docket reference"],["Check","Signature, notes and copy count"],["Update","Attach the scan to the job"]],
   runs:[["Today 08:12","5s","ok","1 matched","€0.01"],["Today 08:09","4s","ok","1 matched","€0.01"],["Today 07:58","6s","ok","1 flagged short","€0.01"]]},
  {id:"o6", name:"Missing POD follow-up", kind:"task", owner:"POD agent", ownerKind:"agent", initials:"PD",
   trigger:"Daily, 10:00", triggerKind:"schedule", next:"Tomorrow", last:"Follow-ups drafted", status:"approval", rate:96, on:true,
   what:"Lists delivered jobs with no POD after two days and drafts a note to the driver or depot. Nothing is sent without a person.",
   why:"A missing POD held up billing and nobody noticed until month end.",
   steps:[["Trigger","Every day at 10:00"],["Find","Delivered jobs with no POD after 48 hours"],["Draft","A note to the driver or depot"],["Approval","Transport office reviews","gate"]],
   runs:[["Today 10:00","12s","ok","3 drafts","€0.01"],["Yesterday 10:00","11s","ok","2 drafts","€0.01"]]},
  {id:"o7", name:"Sage billing batch", kind:"report", owner:"Pricing agent", ownerKind:"agent", initials:"PR",
   trigger:"Fri, 14:00", triggerKind:"schedule", next:"Fri 14:00", last:"Batch prepared", status:"healthy", rate:100, on:true,
   what:"Gathers the week's jobs that have a price and a POD into one batch for Sage, for accounts to approve.",
   why:"Billing waited on two spreadsheets being compared by hand.",
   steps:[["Trigger","Every Friday at 14:00"],["Find","Jobs priced with a POD attached"],["Check","Nothing on hold or under query"],["Draft","Prepare the Sage batch"],["Approval","Accounts approves the batch","gate"],["Update","Post to Sage (simulated)","external"]],
   runs:[["Fri 14:00","52s","ok","1 batch","€0.03"],["Fri 14:00","49s","ok","1 batch","€0.03"]]},
  {id:"o8", name:"Chilled bay check", kind:"task", owner:"Paul Hennessy", ownerKind:"person", initials:"PH",
   trigger:"Every 2 hours", triggerKind:"schedule", next:"14:00", last:"Reading logged", status:"healthy", rate:100, on:true,
   what:"Reads the chilled bay temperatures from Navitas and raises a task when a reading sits outside the agreed range.",
   why:"Readings were checked on paper at the end of a shift.",
   steps:[["Trigger","Every 2 hours"],["Find","Latest readings in Navitas"],["Check","Agreed range for each bay"],["Update","Raise a warehouse task if needed"]],
   runs:[["Today 12:00","3s","ok","In range","€0.00"],["Today 10:00","3s","ok","1 task raised","€0.00"]]},
  {id:"o9", name:"Urgent retrieval watch", kind:"routine", owner:"Orla Mulcahy", ownerKind:"person", initials:"OM",
   trigger:"Urgent request in Total Recall", triggerKind:"event", next:"Event-based", last:"1 assigned today", status:"healthy", rate:100, on:true,
   what:"Watches Total Recall for same-day requests and puts them at the top of the records team's queue.",
   why:"Urgent requests arrived by phone and email and were easy to miss.",
   steps:[["Trigger","An urgent request is logged"],["Find","Box location and custody"],["Check","Who can release it"],["Update","Assign it to the records team"]],
   runs:[["Today 09:20","4s","ok","1 assigned","€0.00"],["Mon 11:05","4s","ok","1 assigned","€0.00"]]}
];

const OPS_FILTERS = [
  ["all","All"], ["routine","Agent routines"], ["automation","Automations"],
  ["report","Scheduled reports"], ["task","Recurring tasks"], ["approval","Needs approval"]
];

const WORK_SECTIONS = [
  {id:"tasks", label:"Tasks", blurb:"Everything assigned to you or your team, in one permission-filtered list.",
   views:["All tasks","Due tasks","Review","Done"], filters:["Due date","Any status","Anyone","Any due date"]},
  {id:"canvas", label:"Canvas", blurb:"Pages, sheets, trackers and files in one place, filed by client and team.",
   views:[], filters:[]},
  {id:"signatures", label:"Signatures", blurb:"Send a PDF, place the fields, and watch it come back signed.",
   views:[], filters:[]},
  {id:"schedules", label:"Calendar", blurb:"Meetings, agent routines and time blocked for tasks, beside the list of what is next.",
   views:[], filters:[]}
];

const WORK_TASKS = [
  {id:"w1", title:"Ask Blackwater Agri for missing weights", status:"In progress", priority:"High", who:"SP",
   due:"Due today", late:false, client:"Blackwater Agri", day:"Today", mins:"15 mins", view:"Due tasks"},
  {id:"w2", title:"Find a driver for route R14", status:"In progress", priority:"High", who:"DF",
   due:"Due 15:00", late:false, client:"Dungarvan depot", day:"Today", mins:"30 mins", view:"Due tasks"},
  {id:"w3", title:"Price yesterday's delivered jobs", status:"Review", priority:"Medium", who:"TK",
   due:"Due today", late:false, client:"Pricing", day:"Today", mins:"25 mins", view:"Review"},
  {id:"w4", title:"Check chilled bay reading WX-301", status:"Not started", priority:"High", who:"PH",
   due:"Due 12:00", late:false, client:"Warehouse", day:"Today", mins:"15 mins", view:"Due tasks"},
  {id:"w5", title:"Retrieve box BX-10482 for Keane Dalton", status:"Not started", priority:"High", who:"OM",
   due:"Due today", late:false, client:"Keane Dalton Solicitors", day:"Today", mins:"40 mins", view:"All tasks"},
  {id:"w6", title:"Approve last week's Sage batch", status:"Done", priority:"Medium", who:"GM",
   due:"Done Friday", late:false, client:"Finance", day:"Fri", mins:"20 mins", view:"Done", done:true}
];

const WORKFLOWS = [
  {name:"Transport inbox intake", state:"live", trigger:"event · email.transport.received",
   actions:[["intake.draft","write"],["approvals.route","write"]], lastRun:"Today 09:12",
   result:"ok", resultKind:"ok", runSummary:"14 ok",
   runs:["ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok"]},
  {name:"Irregular price review", state:"live", trigger:"event · pricing.price.irregular",
   actions:[["approvals.route","read"],["notify.inbox","write"]], lastRun:"Today 08:54",
   result:"ok", resultKind:"ok", runSummary:"14 ok",
   runs:["ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok"]},
  {name:"Missing POD escalation", state:"live", trigger:"event · pod.awaiting.48h",
   actions:[["notify.inbox","write"]], lastRun:"Today 10:00",
   result:"ok", resultKind:"ok", runSummary:"12 ok",
   runs:["idle","idle","ok","ok","ok","ok","ok","ok","idle","ok","ok","ok","ok","ok"]},
  {name:"Sage billing batch (simulated)", state:"live", trigger:"approval · finance.batch.approved",
   actions:[["sage.prepare","external"]], lastRun:"Fri 14:00",
   result:"ok", resultKind:"ok", runSummary:"14 ok",
   runs:["ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok"]}
];

const SCHEDULES = [
  {id:"s1", name:"Morning operations brief", cadence:"Every weekday · 06:30", next:"Tomorrow 06:30", owner:"Operations Briefing agent", on:true, day:1},
  {id:"s2", name:"Dispatch packs for tomorrow", cadence:"Daily · 15:30", next:"Today 15:30", owner:"Docket agent", on:true, day:1},
  {id:"s3", name:"Price suggestions", cadence:"Daily · 17:00", next:"Today 17:00", owner:"Pricing agent", on:true, day:0},
  {id:"s4", name:"Missing POD follow-up", cadence:"Daily · 10:00", next:"Tomorrow 10:00", owner:"POD agent", on:true, day:3},
  {id:"s5", name:"Sage billing batch", cadence:"Fridays · 14:00", next:"Fri 14:00", owner:"Pricing agent", on:true, day:4}
];

const WIDGET_DEFS = [["brief","Morning brief"],["inbox","Agents"],["work","My work"],["activity","Activity"],["kpi","Today's numbers"],["visits","Today by division"]];
const WORK_WIDGETS = [
  {id:"queue", label:"My queue", value:"5", hint:"assigned to you", icon:"work", queue:"mine"},
  {id:"late", label:"Running late", value:"2", hint:"past their due date", icon:"health", queue:"overdue"},
  {id:"unassigned", label:"Unassigned", value:"1", hint:"nobody owns it yet", icon:"teams", queue:"unassigned"},
  {id:"week", label:"Next 7 days", value:"6", hint:"due this week", icon:"visits", queue:"upcoming"}
];
const PERSONALITIES = ["Straight-talking","Warm","Formal","Dry"];
const ANSWER_STYLES = ["Short answers","Show the working","Ask before acting"];
/* Every context source and every registered tool the agent could be granted —
   the builder shows the whole catalogue, grouped, rather than a sample. */
const CONTEXT_DEFS = [
  ["Customers","records","Accounts, contacts, agreements"],
  ["People","records","Staff, customer contacts and drivers"],
  ["Files","records","Rate cards, agreements and scans"],
  ["Jobs","work","Transport jobs from intake to billing"],
  ["Routes","work","Tomorrow's runs, vehicles and drivers"],
  ["Approvals","work","What is waiting on a decision"],
  ["Rate cards","money","Agreed rates and minimum charges"],
  ["PODs","money","Signed dockets and their scans"],
  ["Warehouse stock","records","Read from Navitas, never written"],
  ["Storage boxes","records","Read from Total Recall, never written"],
  ["Activity log","system","Every event, agent and human"],
  ["Modules","system","What this client has installed"]
];
const CONTEXT_SOURCES = CONTEXT_DEFS.map(c => c[0]);
const SKILL_DEFS = [
  ["Search records","read"],["Summarise activity","read"],["Read rate cards","read"],
  ["Read Navitas stock","read"],["Read Total Recall boxes","read"],
  ["Draft email","write"],["Create task","write"],["Draft job","write"],
  ["Prepare dispatch pack","write"],["Raise approval","write"],
  ["Create Eureka job","external"],["Request print","external"],["Prepare Sage batch","external"]
];
/* The two questions the agent asks back once it knows the job. */
const TRAIN_PHASES = [
  ["Reading the whole ontology", "4,820 records"],
  ["Learning how this business words things", "organisation → customer"],
  ["Researching the logistics domain", "12 sources"],
  ["Writing its own system prompt", "1,240 tokens"]
];
const BRIEF_QUESTIONS = [
  {title:"What should it cover?", sub:"Pick as many as you like. We can refine it later.",
   options:[["Calendar","Meetings and what is coming up"],["Email","Unread and actionable inbox items"],
            ["Records","Customers that moved since yesterday"],["Billing","Jobs ready to bill and anything held"],
            ["Something else","Tell me in the next message"]]},
  {title:"When should it land?", sub:"One is enough to start.",
   options:[["Every morning 07:30","Before the yard opens"],["Weekdays 08:00","Monday to Friday only"],
            ["Only when something changes","Event-driven, no noise"],["On demand","When you ask for it"]]}
];
/* The words under a name, keyed to the same state the face lights with. */
const STATE_LABELS = {working:"working", thinking:"thinking", waiting:"waiting on you",
  complete:"up to date", attention:"needs you", idle:"idle"};

/* Every agent is a ball with two eyes (components/AgentFace.tsx); this picks its eyes.
   The ids are the ones agents already store, from when they named an outline. */
const FACE_SHAPES = [
  ["crown-pebble","Steady eyes"],["executive-capsule","Round eyes"],["shield","Keen eyes"],
  ["glass-visor","Visor"],["control-cube","Square eyes"],["low-dome","Smiling eyes"],
  ["offset-pebble","Soft eyes"],["rim-capsule","Narrow eyes"],["wide-eyed","Wide eyes"],
  ["precision-brow","Lidded eyes"],["tall-unit","Small eyes"],["soft-asymmetric","One eye"]
];
/* Agent colours. Each pair is [deep, name, shell]: the shell is the bright body
   every theme shows, the deep tone draws the eyes. The first value is the id an
   agent stores. The badge on the shoulder keeps the state, cut out from the body. */
const FACE_TINTS = [
  ["#191c1f","Lemon","#ffd35c"],["#1b2430","Sky","#5eaefc"],["#241b2e","Violet","#a98bff"],
  ["#2a2118","Tangerine","#ff9f5a"],["#16241f","Mint","#4fdaa0"],["#2b1b1e","Coral","#ff7b8f"],
  ["#10282a","Teal","#38cfd0"],["#1f2a10","Lime","#b5e655"]
];

/* ---- ontology graph: generation, Dijkstra traversal, canvas render ---- */
const CLUSTERS = [
  ["Customers",     "#36577d", 0.00, 0.62, 46],
  ["People",        "#5b86b8", 0.90, 0.70, 52],
  ["Files",         "#8a72c0", 1.75, 0.66, 58],
  ["Jobs",          "#b89a53", 2.55, 0.72, 44],
  ["PODs",          "#c2665a", 3.35, 0.60, 38],
  ["Boxes",         "#4f9a6a", 4.15, 0.70, 40],
  ["Locations",     "#c98a46", 4.95, 0.64, 30],
  ["Approvals",     "#5f6fc0", 5.65, 0.72, 34]
];

function mulberry(seed){
  return function(){
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* Hub-and-spoke clusters around a dense phyllotaxis core, in unit space
   (-1..1 on both axes) so the layout is resolution independent. */
const _hexCache = {};
function hexRGB(hex){
  if (_hexCache[hex]) return _hexCache[hex];
  const h = hex.replace("#", "");
  const v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  _hexCache[hex] = v;
  return v;
}


function buildGraph(){
  const rnd = mulberry(20260902);
  const nodes = [], edges = [], adj = [];
  const add = (x, y, z, r, cluster, kind) => {
    nodes.push({x, y, z, r, cluster, kind}); adj.push([]); return nodes.length - 1;
  };
  const link = (a, b) => {
    const dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y, dz = nodes[a].z - nodes[b].z;
    const w = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.004;
    const id = edges.length;
    edges.push({a, b, w});
    adj[a].push([b, w, id]); adj[b].push([a, w, id]);
  };

  // the core is a filled sphere on a Fibonacci lattice, not a disc
  const CORE = 880, coreIds = [];
  for (let i = 0; i < CORE; i++){
    const t = (i + 0.5) / CORE;
    const phi = Math.acos(1 - 2 * t);
    const theta = i * 2.39996;
    const shell = 0.16 + 0.28 * Math.pow(rnd(), 0.5);
    const grade = rnd();
    coreIds.push(add(
      Math.sin(phi) * Math.cos(theta) * shell * 1.04,
      Math.cos(phi) * shell * 0.96,
      Math.sin(phi) * Math.sin(theta) * shell,
      grade < 0.06 ? 3.4 + rnd() * 1.4 : grade < 0.3 ? 2.1 + rnd() * 0.7 : 1.0 + rnd() * 0.8, 0, "core"));
  }
  // lattice neighbours plus a mesh of chords, so the sphere reads as a volume
  for (let i = 1; i < coreIds.length; i++){
    link(coreIds[i], coreIds[i - 1]);
    if (i >= 13) link(coreIds[i], coreIds[i - 13]);
    if (i >= 21 && i % 2 === 0) link(coreIds[i], coreIds[i - 21]);
    if (i >= 34 && i % 3 === 0) link(coreIds[i], coreIds[i - 34]);
    if (i >= 55 && i % 4 === 0) link(coreIds[i], coreIds[i - 55]);
    if (i >= 89 && i % 5 === 0) link(coreIds[i], coreIds[i - 89]);
    if (i % 6 === 0) link(coreIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
  }

  // a mid shell between the nucleus and the lobes: the layer that makes it
  // read as a network rather than a ball with satellites
  const MID = 560, midIds = [];
  for (let i = 0; i < MID; i++){
    const t = (i + 0.5) / MID;
    const phi = Math.acos(1 - 2 * t), theta = i * 2.39996 + 0.7;
    const d = 0.52 + 0.16 * Math.pow(rnd(), 0.6);
    const g2 = rnd();
    midIds.push(add(
      Math.sin(phi) * Math.cos(theta) * d * 1.02,
      Math.cos(phi) * d * 0.96,
      Math.sin(phi) * Math.sin(theta) * d,
      g2 < 0.05 ? 2.6 + rnd() * 1.0 : g2 < 0.3 ? 1.6 + rnd() * 0.6 : 0.8 + rnd() * 0.7, 0, "core"));
  }
  for (let i = 0; i < midIds.length; i++){
    if (i >= 1) link(midIds[i], midIds[i - 1]);
    if (i >= 17) link(midIds[i], midIds[i - 17]);
    if (i >= 29 && i % 2 === 0) link(midIds[i], midIds[i - 29]);
    // radial spokes tying the shell to the nucleus
    if (i % 2 === 0) link(midIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
    if (i % 9 === 0) link(midIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
  }

  // clusters ride a sphere: each hub gets its own latitude as well as longitude
  const hubs = [], clusterLeaves = [];
  const onSphere = (lon, lat, d0) => { const d = d0 * 1.22;
    return [Math.cos(lat) * Math.cos(lon) * d * 1.02, Math.sin(lat) * d * 0.96, Math.cos(lat) * Math.sin(lon) * d]; };
  CLUSTERS.forEach((c, ci) => {
    const [, , ang, dist, leaves] = c;
    const lat = (ci % 2 ? 1 : -1) * (0.26 + rnd() * 0.5);
    const wob = 1.06 + rnd() * 0.16;
    const hp = onSphere(ang, lat, dist * wob);
    const hub = add(hp[0], hp[1], hp[2], 5.4, ci, "hub");
    hubs.push(hub);
    const mine = [];
    clusterLeaves.push(mine);
    for (let k = 0; k < 3; k++) link(hub, coreIds[Math.floor(rnd() * coreIds.length)]);
    for (let k = 0; k < 5; k++) link(hub, midIds[Math.floor(rnd() * midIds.length)]);

    const subs = 5 + Math.floor(rnd() * 4);
    const subIds = [];
    for (let s = 0; s < subs; s++){
      const sa = ang + (rnd() - 0.5) * 0.52, sl = lat + (rnd() - 0.5) * 0.3;
      const sd = dist + 0.08 + rnd() * 0.18;
      const sp = onSphere(sa, sl, sd);
      const sub = add(sp[0], sp[1], sp[2], 3.2, ci, "sub");
      subIds.push(sub);
      link(sub, hub);
      if (s > 0 && rnd() < 0.7) link(sub, subIds[s - 1]);
      const fan = Math.floor((leaves * 7.4) / subs);
      const spread = 0.17 + rnd() * 0.2;
      let prev = -1;
      for (let l = 0; l < fan; l++){
        const la = sa + (rnd() - 0.5) * spread * 2 + (rnd() - 0.5) * 0.06;
        const ll = sl + (rnd() - 0.5) * spread * 1.1;
        const ld = sd + 0.03 + Math.pow(rnd(), 0.8) * 0.17;
        const lp = onSphere(la, ll, ld);
        const lg = rnd();
        const leaf = add(lp[0], lp[1], lp[2],
          lg < 0.08 ? 2.8 + rnd() * 1.2 : lg < 0.34 ? 1.8 + rnd() * 0.6 : 1.0 + rnd() * 0.7, ci, "leaf");
        link(leaf, sub);
        mine.push(leaf);
        if (rnd() < 0.14) link(leaf, hub);
        if (prev >= 0 && rnd() < 0.34) link(leaf, prev);
        if (rnd() < 0.16) link(leaf, midIds[Math.floor(rnd() * midIds.length)]);
        prev = leaf;
      }
    }
  });
  // far satellites hanging off the outer leaves
  CLUSTERS.forEach((c, ci) => {
    const [, , ang, dist] = c;
    for (let s = 0; s < 7; s++){
      const sa = ang + (rnd() - 0.5) * 1.5, sl = (rnd() - 0.5) * 1.3;
      const sd = dist + 0.42 + rnd() * 0.22;
      const ap = onSphere(sa, sl, sd);
      const anchor = add(ap[0], ap[1], ap[2], 2.4, ci, "sub");
      link(anchor, hubs[ci]);
      const n = 14 + Math.floor(rnd() * 18);
      for (let l = 0; l < n; l++){
        const la = sa + (rnd() - 0.5) * 0.9, ll = sl + (rnd() - 0.5) * 0.7;
        const ld = sd + 0.02 + Math.pow(rnd(), 0.8) * 0.18;
        const p = onSphere(la, ll, ld);
        const leaf = add(p[0], p[1], p[2], 0.8 + rnd() * 0.9, ci, "leaf");
        link(leaf, anchor);
        clusterLeaves[ci].push(leaf);
      }
    }
  });

  // two hub rings and long chords across the sphere
  hubs.forEach((h, i) => {
    link(h, hubs[(i + 1) % hubs.length]);
    link(h, hubs[(i + 2) % hubs.length]);
    if (i % 3 === 0) link(h, hubs[(i + 4) % hubs.length]);
  });
  // neighbouring clusters share records, so their leaves cross-link
  for (let ci = 0; ci < clusterLeaves.length; ci++){
    const a = clusterLeaves[ci], b = clusterLeaves[(ci + 1) % clusterLeaves.length];
    const n = 26 + Math.floor(rnd() * 16);
    for (let k = 0; k < n; k++){
      link(a[Math.floor(rnd() * a.length)], b[Math.floor(rnd() * b.length)]);
    }
    // and a good number reach right across to the far side
    for (let k = 0; k < 12; k++){
      const far = clusterLeaves[(ci + 3) % clusterLeaves.length];
      link(a[Math.floor(rnd() * a.length)], far[Math.floor(rnd() * far.length)]);
    }
    for (let k = 0; k < 8; k++){
      const far = clusterLeaves[(ci + 4) % clusterLeaves.length];
      link(a[Math.floor(rnd() * a.length)], far[Math.floor(rnd() * far.length)]);
    }
  }

  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const n of nodes){
    if (n.x < minX) minX = n.x; if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y; if (n.y > maxY) maxY = n.y;
    if (n.z < minZ) minZ = n.z; if (n.z > maxZ) maxZ = n.z;
  }
  const bounds = {minX, maxX, minY, maxY, cx:(minX + maxX) / 2, cy:(minY + maxY) / 2,
    cz:(minZ + maxZ) / 2, w:maxX - minX, h:maxY - minY, d:maxZ - minZ,
    radius: Math.max(maxX - minX, maxY - minY, maxZ - minZ) / 2,
    reach: nodes.reduce((m, n) => Math.max(m, Math.sqrt(n.x * n.x + n.y * n.y + n.z * n.z)), 0)};
  return {nodes, edges, adj, hubs, coreIds, bounds};
}

export {
  INK,
  BODY,
  DIM,
  FAINT,
  LIME,
  GREEN,
  AMBER,
  RED,
  NEUTRAL,
  MONO,
  ICONS,
  REC_SECTIONS,
  CONTACTS,
  FILE_TREE,
  ONTO_NODES,
  ONTO_EDGES,
  REC_TEMPLATES,
  REC_TEMPLATE_CATS,
  PEOPLE,
  ROLE_LEVELS,
  PERM_KEYS,
  GRANT_DEFS,
  ROLE_SCOPES,
  DEFAULT_PERMS,
  INTEGRATIONS,
  BG_DEFS,
  THEMES,
  ADMIN_ICONS,
  ADMIN_CARDS,
  ADMIN_GROUPS,
  ADMIN_CHOICES,
  SRC_TINT,
  SRC_ABBR,
  DATA_EVENTS,
  PEOPLE_EVENTS,
  AI_EVENTS,
  STREAM_DEFS,
  NAV,
  OWNER,
  NOTIFY,
  TEAM_TODAY,
  GEO,
  ITEMS,
  ORDER,
  ANSWERS,
  synthesizeCustomArea,
  pickAnswer,
  ORGS,
  TEAMS,
  LOCATIONS,
  AGENT_DEFS,
  KPI_DEFS,
  ASPECT_DEFS,
  ASPECT_ACTIVITY,
  FILTER_GROUPS,
  DASHBOARD_IDEAS,
  OPS_DEFS,
  OPS_FILTERS,
  WORK_SECTIONS,
  WORK_TASKS,
  WORKFLOWS,
  SCHEDULES,
  WIDGET_DEFS,
  WORK_WIDGETS,
  PERSONALITIES,
  ANSWER_STYLES,
  CONTEXT_DEFS,
  CONTEXT_SOURCES,
  SKILL_DEFS,
  TRAIN_PHASES,
  BRIEF_QUESTIONS,
  STATE_LABELS,
  FACE_SHAPES,
  FACE_TINTS,
  CLUSTERS,
  mulberry,
  _hexCache,
  hexRGB,
  buildGraph
};
