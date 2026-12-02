/* Seed data for Work › Canvas (pages, sheets, trackers, pipelines and files).
   Re-skin per client like data.js: names, folders, people and contents.
   Cappoquin Logistics: records, runs and customers follow the demo seed (src/ops/seed.ts); other
   counts are sample figures. Nothing here states revenue, profit, savings or a binding tariff:
   rates live in schedules the parties agree. */

/* People who own or edit things. "me" is whoever is signed in. */
export const CANVAS_PEOPLE = {
  me:       {name:"Thomas Kiely", short:"Me", initials:"TK", tint:"var(--accent)"},
  dermot:   {name:"Dermot Flynn", short:"Dermot Flynn", initials:"DF", tint:"#a8e0c0"},
  siobhan:  {name:"Siobhán Power", short:"Siobhán Power", initials:"SP", tint:"#9fd6f0"},
  grainne:  {name:"Gráinne Murphy", short:"Gráinne Murphy", initials:"GM", tint:"#e6c78a"},
  paul:     {name:"Paul Hennessy", short:"Paul Hennessy", initials:"PH", tint:"#e2a08c"},
  orla:     {name:"Orla Mulcahy", short:"Orla Mulcahy", initials:"OM", tint:"#9fb4ff"},
  uploaded: {name:"Uploaded", short:"Uploaded", initials:"", tint:""},
  signed:   {name:"Signatures", short:"Signatures", initials:"", tint:""}
};

export const CANVAS_FOLDERS = [
  {id:"customers", name:"Customers", parent:null},
  {id:"knockmeal", name:"Knockmeal Foods", parent:"customers"},
  {id:"corran", name:"Corrán Retail", parent:"customers"},
  {id:"ardfinnan", name:"Ardfinnan Dairy", parent:"customers"},
  {id:"keanedalton", name:"Keane Dalton Solicitors", parent:"customers"},
  {id:"ops", name:"Operations", parent:null},
  {id:"transport", name:"Transport", parent:"ops"},
  {id:"warehouse", name:"Warehouse", parent:"ops"},
  {id:"records", name:"Document storage", parent:"ops"},
  {id:"accounts", name:"Pricing and accounts", parent:"ops"},
  {id:"hr", name:"People and drivers", parent:"ops"},
  {id:"compliance", name:"Compliance", parent:null},
  {id:"signed", name:"Signed documents", parent:null},
  {id:"templates", name:"Templates", parent:null}
];

/* kind: page | sheet | tracker | pipeline | pdf | image | file
   access: me (only me) | people (n people) | company | public (link) | records
   ago: minutes since the last activity. live: who has it open right now. */
export const CANVAS_DOCS = [
  {id:"d-dispatch", title:"Tomorrow's dispatch checklist", kind:"tracker", folder:"transport", owner:"siobhan", access:"people", people:4, ago:35, shared:true, live:["siobhan","dermot"]},
  {id:"d-corran-xmas", title:"Corrán Christmas runs", kind:"page", folder:"corran", owner:"dermot", access:"people", people:3, ago:52, shared:true, live:["dermot"]},
  {id:"d-c2", title:"WX-301 chilled bay C2 follow-up", kind:"page", folder:"warehouse", owner:"paul", access:"people", people:3, ago:95, shared:true},
  {id:"d-runs", title:"Run capacity, tomorrow", kind:"sheet", folder:"transport", owner:"dermot", access:"company", ago:60 * 3, shared:true, starred:true, live:["dermot"]},
  {id:"d-chilled", title:"Chilled bay C2 readings, last night", kind:"sheet", folder:"warehouse", owner:"paul", access:"people", people:3, ago:60 * 5, shared:true},
  {id:"d-pricing", title:"How we price irregular loads", kind:"page", folder:"accounts", owner:"me", access:"people", people:2, ago:60 * 14, starred:true},
  {id:"d-monthend", title:"Month-end cut-off checklist", kind:"tracker", folder:"accounts", owner:"grainne", access:"company", ago:60 * 20, shared:true, starred:true},
  {id:"d-boxes", title:"Boxes held by customer", kind:"sheet", folder:"records", owner:"orla", access:"company", ago:60 * 26, shared:true},
  {id:"d-retrieval", title:"Urgent retrieval procedure", kind:"page", folder:"records", owner:"orla", access:"company", ago:60 * 24 * 2, shared:true},
  {id:"d-pod", title:"POD exceptions playbook", kind:"page", folder:"transport", owner:"siobhan", access:"company", ago:60 * 24 * 5, shared:true},
  {id:"d-knockmeal-plan", title:"Knockmeal Foods account notes", kind:"page", folder:"knockmeal", owner:"me", access:"me", ago:60 * 24 * 6},
  {id:"d-onboarding", title:"Relief driver onboarding", kind:"page", folder:"hr", owner:"dermot", access:"company", ago:60 * 24 * 9, shared:true},
  {id:"f-c2-readings", title:"Navitas probe export, bay C2.pdf", kind:"pdf", folder:"warehouse", owner:"uploaded", access:"records", ago:60 * 6, size:"184 KB", pages:2,
   body:["Probe readings for chilled bay C2 overnight, every ten minutes, exported from Navitas.",
     "Probe C2-3 read above 5 °C from 03:10 to 03:52. Probes C2-1 and C2-2 stayed between 2 and 5 °C all night.",
     "Raised as WX-301. The pallets in the bay belong to Ardfinnan Dairy Co-op."]},
  {id:"f-keane-auth", title:"Keane Dalton authorised requesters.pdf", kind:"pdf", folder:"keanedalton", owner:"uploaded", access:"records", ago:60 * 24 * 40, size:"96 KB", pages:1,
   body:["The people Keane Dalton Solicitors allow to request or receive their archive boxes. Sinéad Walsh, office manager, is on the list.",
     "Changes to the list come in writing from a partner and are recorded in Total Recall the same day."]},
  {id:"f-fleet", title:"Fleet compliance file 2026.pdf", kind:"pdf", folder:"compliance", owner:"uploaded", access:"records", ago:60 * 24 * 30, size:"2.1 MB", pages:8,
   body:["Roadworthiness test dates, tachograph calibration and operator licence details for all 45 vehicles.",
     "Two vehicles are in the workshop this week for scheduled service."]},
  {id:"f-cpc", title:"Driver CPC and licence checks 2026.pdf", kind:"pdf", folder:"compliance", owner:"uploaded", access:"records", ago:60 * 24 * 48, size:"1.4 MB", pages:6,
   body:["Licence category, Driver CPC expiry and tachograph card expiry for all 32 drivers and the relief list.",
     "Checked against the licence record each quarter. The next check is due in January."]},
  {id:"f-signed-ardfinnan", title:"Ardfinnan Dairy warehouse SLA (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 19, size:"210 KB", pages:2,
   body:["Warehouse service level agreement between Cappoquin Logistics and Ardfinnan Dairy Co-op. Demo signatures: Michael Hogan and Thomas Kiely.",
     "Chilled bays held between 2 and 5 °C and probed every ten minutes. Temperature records are available to Ardfinnan on request."]},
  {id:"f-signed-driver", title:"Relief driver agreement, Tadhg Morrissey (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 8, size:"96 KB", pages:2,
   body:["Relief driver agreement between Cappoquin Logistics and Tadhg Morrissey. Demo signatures: Thomas Kiely and Tadhg Morrissey."]},
  {id:"f-signed-deise", title:"Déise Engineering box intake receipt (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 4, size:"64 KB", pages:1,
   body:["Receipt for 36 archive boxes taken in from Déise Engineering this morning (RQ-2289). Demo signatures: Orla Mulcahy and Alan Cleary."]},
  {id:"f-signed-kerrigan", title:"Kerrigan Wholesale delivery site access (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 29, size:"151 KB", pages:1,
   body:["Site access for deliveries to Kerrigan Wholesale, Naas. Demo signatures: Fiachra Kerrigan and Dermot Flynn."]},
  {id:"f-signed-corran", title:"Corrán Retail rate card agreement (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 60, size:"240 KB", pages:2,
   body:["Rate card agreement between Cappoquin Logistics and Corrán Retail Group to 31 March 2027. Demo signatures: Thomas Kiely and Rachel Doyle.",
     "The per-pallet rates are in Schedule A, held with Pricing. Extra runs and anything off the card are quoted separately."]},
  {id:"d-tpl-handover", title:"Run handover note", kind:"page", folder:"templates", owner:"dermot", access:"company", ago:60 * 24 * 34, shared:true},
  {id:"d-tpl-survey", title:"Delivery site survey", kind:"page", folder:"templates", owner:"siobhan", access:"company", ago:60 * 24 * 41, shared:true},
  {id:"d-tpl-costing", title:"Irregular load costing", kind:"sheet", folder:"templates", owner:"me", access:"company", ago:60 * 24 * 48},
  {id:"b-runs-old", title:"Run capacity, old layout", kind:"sheet", folder:"transport", owner:"dermot", access:"company", ago:60 * 24 * 9, binned:true},
  {id:"b-xmas", title:"Christmas run dates, draft", kind:"page", folder:"", owner:"siobhan", access:"company", ago:60 * 24 * 3, binned:true, shared:true}
];

/* Page contents. Each block: [type, text, checked]. Types: h1 h2 h3 p bullet number todo quote callout divider */
export const CANVAS_PAGES = {
  "d-corran-xmas": [
    ["callout","Corrán's agreed card runs to March 2027. Extra Christmas runs are outside it, so Thomas prices them."],
    ["h2","What Rachel asked for"],
    ["p","Extra Dublin store runs from the second week of December, on top of the orders that come in by API. Store dockets follow by email as they do now."],
    ["h2","What we need to work out"],
    ["todo","How many extra runs a week, and which stores", false],
    ["todo","Which vehicles and drivers, with the relief list", false],
    ["todo","A price for the extra runs, from Thomas", false],
    ["todo","Docket copies and return copies for each extra run", true],
    ["h2","Contacts"],
    ["bullet","Rachel Doyle, inbound logistics. Orders by API, dockets by email."],
    ["bullet","Store dockets go to transport@, never to a personal inbox."]
  ],
  "d-c2": [
    ["callout","WX-301: probe C2-3 read above 5 °C for 42 minutes overnight, from 03:10 to 03:52."],
    ["h2","What we know"],
    ["p","71 Ardfinnan Dairy pallets were in bay C2. Probes C2-1 and C2-2 stayed in range. Ardfinnan have 19 loads booked for tomorrow and ask for temperature records on request."],
    ["h2","Next steps"],
    ["todo","Ger to check the probe and the door seal on C2", false],
    ["todo","Paul to decide on the pallets in the bay", false],
    ["todo","Readings filed with the Ardfinnan pallets", true],
    ["p","Navitas stays the stock record. Nothing is moved or held in Navitas without a scan on the floor."]
  ],
  "d-pricing": [
    ["p","How Thomas prices a load that no rate card covers. Pricing lines up the comparables; the price is always a person's."],
    ["h2","What counts as irregular"],
    ["bullet","Long lengths, crated machinery, mixed pallets and part loads"],
    ["bullet","Anything for a customer without an agreed card"],
    ["h2","The steps"],
    ["number","Read the job: pallets, weight, size and where it went."],
    ["number","Look at the comparable jobs Pricing found, and how close each one is."],
    ["number","Set the price. Nothing is saved until you do."],
    ["number","If the job details are unclear, ask the desk before pricing it."],
    ["divider"],
    ["p","Suggestions are never tariffs. A customer's rate comes from the schedule they agreed, or from Thomas."]
  ],
  "d-retrieval": [
    ["p","What happens when a customer needs a box the same day."],
    ["h2","The steps"],
    ["number","Check the requester is on the customer's authorised list in Total Recall."],
    ["number","For a legal or medical client, Thomas authorises the release."],
    ["number","Niall pulls the box and scans it out. Total Recall logs the movement."],
    ["number","The box goes on the local van, R21 or R22, and is handed only to the named person."],
    ["h2","On return"],
    ["todo","Check the seal and scan the box back in", false],
    ["todo","Put it back to its own location", false]
  ],
  "d-pod": [
    ["p","What to do when a signed docket doesn't match its job."],
    ["h2","Common exceptions"],
    ["bullet","Signed but no printed name: ring the consignee and note who signed"],
    ["bullet","Signed for fewer pallets than we sent: raise it with the customer the same day"],
    ["bullet","Damage noted on the docket: photo, note and a call to the customer"],
    ["h2","Rules"],
    ["p","The paper docket stays the record. POD never attaches a scan it isn't sure of, and the job is held out of the Sage batch until the POD is in."]
  ],
  "d-knockmeal-plan": [
    ["callout","2027 haulage terms are with Úna in Signatures, signed on our side."],
    ["h2","Where the account stands"],
    ["p","Knockmeal send most of their bookings by email with the docket attached, and store pallets in the ambient warehouse. R07 Kildare carries their Naas and Newbridge loads."],
    ["h2","To do"],
    ["todo","Get the 2027 haulage terms signed", false],
    ["todo","Ask Úna to put weights on every booking email", true],
    ["todo","Offer the Eureka portal for bookings", false]
  ],
  "d-onboarding": [
    ["p","What a new relief driver needs before their first run, in the order they need it."],
    ["h2","Before the first run"],
    ["todo","Licence, Driver CPC and tachograph card checked and copied into Compliance", false],
    ["todo","Relief driver agreement signed", false],
    ["todo","Ride along on one run with a regular driver", false],
    ["h2","On the day"],
    ["todo","Collect the run pack and check every docket is there", false],
    ["todo","Hand in the signed return copies at the end of the run", false]
  ],
  "d-tpl-handover": [
    ["h2","Run"],
    ["p","Run number, vehicle, driver and first departure."],
    ["h2","Jobs"],
    ["p","Anything unusual: timed windows, site rules, crated or long loads."],
    ["h2","Pack"],
    ["p","Docket copies prepared, print requested, confirmed printed."],
    ["h2","Notes for the driver"],
    ["p","Who to ring at each stop if something is wrong."]
  ],
  "d-tpl-survey": [
    ["p","Fill this in for a new delivery site. Photos go in the customer's folder."],
    ["h2","Site"],
    ["bullet","Address, Eircode and gate"],
    ["bullet","Opening hours and booking-in rules"],
    ["h2","Access"],
    ["bullet","Largest vehicle the yard takes"],
    ["bullet","Forklift or tail lift needed"],
    ["h2","Contacts"],
    ["p","Who signs for deliveries, and their number."]
  ],
  "b-xmas": [
    ["p","Last runs before Christmas on 23 Dec. The depot reopens on 29 Dec. Records store requests answered from 2 Jan."]
  ],
  "t-meeting": [
    ["p","Date, time and who was there."],
    ["h2","Decisions"],
    ["bullet",""],
    ["h2","Actions"],
    ["todo","", false]
  ]
};

/* Sheets. rows: first row first; strings starting with = are formulas.
   fmt: per-column number format (eur | pct). bold: 1-based rows drawn bold. */
export const CANVAS_SHEETS = {
  "d-runs": [
    {name:"Tomorrow", widths:{A:190, F:200}, fmt:{E:"pct"}, bold:[1, 10],
     rows:[
       ["Run","Pallets booked","Pallet spaces","Left","Full","Notes"],
       ["R02 Dublin North","18","26","=C2-B2","=B2/C2","CR-77412 docket matched"],
       ["R07 Kildare","10","16","=C3-B3","=B3/C3","Naas, Newbridge, Maynooth"],
       ["R12 Limerick","19","26","=C4-B4","=B4/C4","DP-55120 already on"],
       ["R13 Limerick, Nenagh","11","16","=C5-B5","=B5/C5","No driver yet"],
       ["R18 South East","21","26","=C6-B6","=B6/C6",""],
       ["R20 South East","12","16","=C7-B7","=B7/C7","No driver yet"],
       ["R21 Local","6","12","=C8-B8","=B8/C8","Box drops for Records"],
       [],
       ["These runs","=SUM(B2:B8)","=SUM(C2:C8)","=C10-B10","=B10/C10",""]
     ]}
  ],
  "d-boxes": [
    {name:"Boxes", widths:{A:230}, bold:[1, 8], fmt:{},
     rows:[
       ["Customer","Boxes held","Open requests"],
       ["Keane Dalton Solicitors","6412","1"],
       ["Copper Coast Housing","4105","1"],
       ["Suirside Accountants","2980","1"],
       ["Déise Engineering","1870","1"],
       ["Knockmeal Foods","640","1"],
       [],
       ["All customers","=SUM(B2:B6)","=SUM(C2:C6)"]
     ]}
  ],
  "d-chilled": [
    {name:"Bay C2", widths:{A:120}, bold:[1], fmt:{},
     rows:[
       ["Time","C2-1 °C","C2-2 °C","C2-3 °C","C2-3 over 5 °C by"],
       ["02:50","3.6","3.8","4.6","=ROUND(MAX(D2-5,0),1)"],
       ["03:10","3.7","3.9","5.2","=ROUND(MAX(D3-5,0),1)"],
       ["03:30","3.7","4.0","5.6","=ROUND(MAX(D4-5,0),1)"],
       ["03:50","3.6","3.9","5.1","=ROUND(MAX(D5-5,0),1)"],
       ["04:10","3.5","3.8","4.7","=ROUND(MAX(D6-5,0),1)"],
       ["04:30","3.5","3.7","4.4","=ROUND(MAX(D7-5,0),1)"]
     ]}
  ],
  "d-tpl-costing": [
    {name:"Costing", widths:{A:210}, fmt:{B:"eur", D:"eur"}, bold:[1, 7],
     rows:[
       ["Line","Unit cost","Qty","Total"],
       ["Vehicle time, hours","0","0","=B2*C2"],
       ["Driver time, hours","0","0","=B3*C3"],
       ["Forklift or tail lift","0","1","=B4*C4"],
       ["Tolls","0","1","=B5*C5"],
       [],
       ["Load total","","","=SUM(D2:D5)"]
     ]}
  ],
  "b-runs-old": [
    {name:"Old", widths:{A:190}, fmt:{}, bold:[1],
     rows:[["Run","Pallets"],["R07 Kildare","10"],["R12 Limerick","19"]]}
  ]
};

/* Trackers and pipelines. who: a key of CANVAS_PEOPLE. value: euro, pipelines only.
   No pipeline is seeded: a pipeline carries euro values, and the demo states none. */
export const CANVAS_BOARDS = {
  "d-dispatch": {view:"board",
    columns:[{id:"todo", name:"Not started"},{id:"doing", name:"In progress"},{id:"done", name:"Done"}],
    cards:[
      {id:"c1", title:"Drivers for R13 and R20", col:"doing", who:"dermot", due:"Today", tag:"High"},
      {id:"c2", title:"Place the 71 jobs not on a run", col:"doing", who:"siobhan", due:"Today", tag:"High"},
      {id:"c3", title:"Fix the Eircode that doesn't match its town", col:"todo", who:"siobhan", due:"Today", tag:"Medium"},
      {id:"c4", title:"Confirm printed: the six prepared packs", col:"todo", who:"siobhan", due:"16:30", tag:"Medium"},
      {id:"c5", title:"Weights from Blackwater for Athlone", col:"todo", who:"siobhan", due:"Today", tag:"Medium"},
      {id:"c6", title:"R07 pack prepared", col:"done", who:"dermot", due:"Done", tag:"Low"},
      {id:"c7", title:"Corrán docket matched to CR-77412", col:"done", who:"siobhan", due:"Done", tag:"Low"}
    ]},
  "d-monthend": {view:"table",
    columns:[{id:"todo", name:"Not started"},{id:"doing", name:"In progress"},{id:"done", name:"Done"}],
    cards:[
      {id:"m1", title:"Yesterday's Sage batch posted", col:"doing", who:"grainne", due:"Today", tag:"High"},
      {id:"m2", title:"Nine older loads priced", col:"todo", who:"me", due:"Today", tag:"High"},
      {id:"m3", title:"PODs chased for the 13 held jobs", col:"doing", who:"siobhan", due:"Fri", tag:"Medium"},
      {id:"m4", title:"Storage box counts per customer", col:"todo", who:"orla", due:"Month end", tag:"Medium"},
      {id:"m5", title:"Rate-card batches approved", col:"todo", who:"me", due:"Fri", tag:"Medium"},
      {id:"m6", title:"Cut-off review with Thomas", col:"todo", who:"grainne", due:"Fri", tag:"Medium"}
    ]}
};

/* The template gallery. from: a seeded doc whose contents the template copies. */
export const CANVAS_TEMPLATES = [
  {id:"t-page", kind:"page", title:"Blank page", sub:"Write anything. Type / for blocks", blank:true},
  {id:"t-sheet", kind:"sheet", title:"Blank sheet", sub:"Formulas, totals, tabs", blank:true},
  {id:"t-tracker", kind:"tracker", title:"Blank tracker", sub:"Table and board views", blank:true},
  {id:"t-pipeline", kind:"pipeline", title:"Blank pipeline", sub:"Stages you drag cards through", blank:true},
  {id:"t-meeting", kind:"page", title:"Meeting notes", sub:"Who was there, decisions, actions", from:"t-meeting"},
  {id:"t-handover", kind:"page", title:"Run handover", sub:"Run, jobs, pack and notes for the driver", from:"d-tpl-handover"},
  {id:"t-survey", kind:"page", title:"Delivery site survey", sub:"Site, access and who signs", from:"d-tpl-survey"},
  {id:"t-costing", kind:"sheet", title:"Irregular load costing", sub:"Vehicle, driver and handling lines", from:"d-tpl-costing"},
  {id:"t-runs", kind:"sheet", title:"Run capacity", sub:"Pallets booked against spaces", from:"d-runs"},
  {id:"t-checklist", kind:"tracker", title:"Month-end checklist", sub:"Owners, due dates, status", from:"d-monthend"},
  {id:"t-procedure", kind:"page", title:"Procedure", sub:"The steps, in order, and what to check", from:"d-retrieval"},
  {id:"t-onboard", kind:"page", title:"Driver onboarding", sub:"Before the first run, step by step", from:"d-onboarding"}
];
