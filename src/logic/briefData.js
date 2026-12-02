/* Seed data for Home › Brief, the owner's morning brief. Re-skin per client like data.js.
   The shape is fixed (CLAUDE.md, "Brief"): change the words, never the sections.

   Text tokens keep the demo reading as this morning, whatever day it is opened:
     {today}   this weekday, e.g. "Tuesday"
     {in:N}    the weekday N days from today, e.g. {in:2} on a Tuesday is "Thursday"
     {owner}   the owner's first name (the Home greeting name)
   Sources are keys of BRIEF_SOURCES. Every line names one.
   Cappoquin Logistics: every system here is simulated in the demo. The brief counts jobs, pallets
   and boxes from the seed (src/ops/seed.ts); it never states revenue, profit or savings. */

/* Every tool the brief read this morning and when it last synced. A source may carry `failed`,
   the reason it did not come through; the demo has none, so the rail reads "Every tool came through". */
export const BRIEF_SOURCES = {
  eureka:      {name:"Eureka", abbr:"EU", tint:"#6ad0f0", synced:"06:58"},
  navitas:     {name:"Navitas", abbr:"NV", tint:"#5fe0a8", synced:"06:59"},
  totalrecall: {name:"Total Recall", abbr:"TR", tint:"#9fb4ff", synced:"06:57"},
  sage:        {name:"Sage", abbr:"SG", tint:"#e6c78a", synced:"06:55"},
  outlook:     {name:"Email", abbr:"EM", tint:"#8fc4ff", synced:"06:59"},
  portal:      {name:"Customer portals", abbr:"PT", tint:"#c8b4f0", synced:"06:50"},
  phone:       {name:"Phone line", abbr:"PH", tint:"#f0994b", synced:"06:30"},
  calendar:    {name:"Calendar", abbr:"CA", tint:"#f07a9d", synced:"07:00"},
  pulse:       {name:"Pulse", abbr:"PL", tint:"var(--accent)", synced:"07:00"}
};

export const BRIEF = {
  compiledAt: "07:00",
  readMins: 6,
  /* calm | watch | act: the chip beside the date */
  status: "watch",
  headline: "Three things need you today: nine loads still waiting on a price, a warm night in chilled bay C2, and drivers for R13 and R20.",

  /* Needs you: at most three, the decisions only the owner can make.
     kind: decision | deadline | overdue | risk.
     Actions: done = mark handled with that label, ask = put the question to Helios on Home,
     open = an Approvals id whose work viewer opens.
     sync ties an item to the rest of Pulse: inbox = an ITEMS key, approval = an Approvals id.
     joined: one fact per tool about the same record. Make one item do this: it is the line that sells. */
  needs: [
    {id:"pricing", kind:"overdue", title:"Price the nine loads waiting since last week",
     why:"Delivered between three and nine days ago with no rate card to price them: Blackwater, Tallow, Helvick and Lismore. They can't go to Sage until you set a price. Comparable jobs are lined up beside each one.",
     sources:["eureka","pulse"],
     primary:{label:"Show me", ask:"Which jobs need pricing?"}, secondary:{label:"Tonight", done:"Moved to tonight's pricing"},
     sync:{inbox:"pricing"}},
    {id:"c2", kind:"risk", title:"Chilled bay C2 ran warm overnight",
     joined:[["navitas","Probe C2-3 read above 5 °C for 42 minutes, 03:10 to 03:52, with 71 Ardfinnan Dairy pallets in the bay"],
             ["eureka","19 Ardfinnan loads are booked for tomorrow, and their account asks for temperature records on request"],
             ["pulse","WX-301 has no owner yet. Ger Cummins is on the chilled floor this morning"]],
     primary:{label:"Assign Ger", done:"Assigned to Ger"}, secondary:{label:"Ask", ask:"What happened in chilled bay C2 overnight?"},
     sync:{inbox:"temp"}},
    {id:"drivers", kind:"deadline", title:"R13 and R20 have no driver for tomorrow",
     why:"Both have a vehicle and jobs, Nenagh on R13 and Clonmel and New Ross on R20. The other 22 runs are covered. Docket will prepare their packs but won't mark either run ready until Dermot puts a driver on it.",
     sources:["eureka","pulse"],
     primary:{label:"Show me", ask:"What's holding up tomorrow's dispatch?"}, secondary:{label:"Leave with Dermot", done:"Left with Dermot"},
     sync:{inbox:"drivers"}}
  ],

  /* Everything else that happened, one area each, always in this order:
     inbox | messages | money | customers | operations. Reword titles and summaries; keep the ids.
     summary: the gist in one or two sentences. numbers: optional, what moved off its normal
     (tone up = good, down = bad; spark = recent shape, oldest first, 0 to 1).
     items: what happened, explained. Each has who (a person, company or system), at (when),
     tag [label, tone], title, text (what happened), note (why it matters, or what Pulse did),
     source, and at most one action. person = a key in calendarData.js CAL_PEOPLE for the avatar,
     otherwise initials + tint, otherwise the source's own badge.
     tone: ok | warn | bad | accent | neutral */
  areas: [
    {id:"inbox", title:"Inbox", tab:"Inbox", sources:["outlook"],
     summary:"transport@, accounts@ and records@ since last evening. Five are worth your time and one draft waits for your yes. Job Intake booked or drafted the rest.",
     footer:"Everything else is filed: booking emails drafted as jobs, dockets matched to their orders, and delivery notices.",
     items:[
       {id:"e-blackwater", who:"Donal Kearney", org:"Blackwater Agri", initials:"DK", tint:"#a8e0c0", at:"Yesterday", tag:["Needs reply","warn"],
        title:"Six pallets to Athlone, no weights",
        text:"Booked six pallets for Athlone but gave no weights in the email or the delivery note.",
        note:"Job Intake won't guess a weight, so the job stays a draft. A short reply asking for the weights is drafted and not sent.",
        action:{label:"Read the draft", open:"a1"}, sync:{approval:"a1"}, source:"outlook"},
       {id:"e-corran", who:"Rachel Doyle", org:"Corrán Retail", initials:"RD", tint:"#c8b4f0", at:"Yesterday", tag:["Decide","warn"],
        title:"Extra Christmas runs for the stores",
        text:"Wants to talk about extra Dublin store runs from the second week of December, on top of what comes in by API.",
        note:"Corrán's agreed card runs to March 2027. Extra runs would be priced by you, not by the card.",
        action:{label:"Ask Pulse", ask:"How many Corrán jobs do we run in a week?"}, source:"outlook"},
       {id:"e-mcgrath", who:"Johnny McGrath", org:"McGrath Hardware", initials:"JM", tint:"#e6c78a", at:"Yesterday", tag:["Needs a price","warn"],
        title:"Long lengths to Clonmel",
        text:"Asking for a price on a load of 6 metre lengths to their Clonmel yard next week.",
        note:"Long lengths on McGrath's account are always priced by you. Past McGrath long-length jobs are in Pricing.",
        action:{label:"Ask Pulse", ask:"What did we charge McGrath for long lengths before?"}, source:"outlook"},
       {id:"e-suirvale", who:"Dr. Clodagh Nevin", org:"Suirvale Healthcare", initials:"CN", tint:"#9fd6f0", at:"Yesterday", tag:["FYI","neutral"],
        title:"Monthly POD audit pack",
        text:"Asked for last month's signed dockets in one pack for their audit.",
        note:"POD put the pack together from the scans on file. It waits for a person to check and send.", source:"outlook"},
       {id:"e-faythe", who:"Kieran Furlong", org:"Faythe Home & Garden", initials:"KF", tint:"#f0c48a", at:"Overnight", tag:["Due today","accent"],
        title:"Rosslare container in at 09:30",
        text:"Confirms container FH-ASN-1207 lands at 09:30 with 22 pallets on the notice.",
        note:"Paul has bay space. Goods In will count it against the notice as it comes off.", source:"outlook"}
     ]},

    {id:"messages", title:"Messages and calls", tab:"Messages", sources:["phone","portal"],
     summary:"A voicemail, two portal requests and a note from Dermot. Nothing in here needs you before the stand-up.",
     items:[
       {id:"c-dermot", who:"Dermot Flynn", org:"Transport", person:"dermot", at:"Yesterday", tag:["FYI","neutral"],
        title:"Working on R13 and R20",
        text:"Left a note that he is ringing round the relief list for tomorrow's two open runs.",
        note:"That is the driver item at the top.", source:"phone"},
       {id:"c-helvick", who:"Peadar Ó Faoláin", org:"Helvick Marine", initials:"PÓ", tint:"#e2a08c", at:"Yesterday", tag:["Voicemail","accent"],
        title:"Voicemail about the outboard",
        text:"Asked that the crated outboard on HM-2207 travels upright and is offloaded by forklift at Liffey Boats, Newbridge.",
        note:"Docket added his note to the R07 run sheet.",
        action:{label:"Call back", done:"Called back"}, source:"phone"},
       {id:"c-decies", who:"Brendan Hearne", org:"Decies Packaging", initials:"BH", tint:"#b8e0a0", at:"Overnight", tag:["Duplicate","neutral"],
        title:"DP-55120 sent twice",
        text:"Resent DP-55120 by email after booking it on the portal. It is the Moloney Foodservice delivery to Limerick.",
        note:"It is already on R12, so no second job was made.", source:"portal"},
       {id:"c-suirside", who:"Ronan Butler", org:"Suirside Accountants", initials:"RB", tint:"#9fb4ff", at:"Overnight", tag:["Retrieval","neutral"],
        title:"Three boxes for Carrick-on-Suir",
        text:"Asked for three archive boxes through the Total Recall portal (RQ-2290).",
        note:"Niall has them staged for the R21 local run.", source:"portal"}
     ]},

    {id:"money", title:"Pricing and billing", tab:"Billing", sources:["eureka","sage"],
     summary:"Yesterday's jobs are all priced, and 192 of them have their POD and are ready for Gráinne's Sage batch. Thirteen wait on a signed docket.",
     numbers:[
       {label:"Ready for Sage", value:"192", delta:"of 205 priced", tone:"up", note:"priced with a POD attached", source:"sage",
        spark:[.52,.58,.55,.62,.6,.66,.7,.74,.8]},
       {label:"Waiting on a price", value:"9", delta:"3 to 9 days old", tone:"down", note:"delivered with no rate card", source:"eureka",
        spark:[.3,.32,.4,.38,.44,.5,.56,.62,.7]}
     ],
     items:[
       {id:"m-sage", who:"Gráinne Murphy", org:"Accounts", person:"grainne", at:"Yesterday", tag:["Ready","ok"],
        title:"Sage batch prepared",
        text:"192 jobs priced and with their POD attached are in a batch for Sage. Gráinne posts it; nothing goes to Sage on its own.",
        action:{label:"View batch", open:"a4"}, sync:{approval:"a4"}, source:"sage"},
       {id:"m-pod", who:"POD", at:"Yesterday", tag:["Held","warn"],
        title:"13 jobs held for a signed docket",
        text:"Priced, but the paper POD hasn't come back from the driver yet, so they stay out of the batch.",
        note:"They go in the next batch as soon as each docket is scanned and matched.", source:"eureka"},
       {id:"m-cards", who:"Rate cards", at:"Yesterday", tag:["To approve","accent"],
        title:"Rate-card jobs grouped by customer",
        text:"Corrán, Faythe, Decies and Suirvale jobs are priced at their agreed cards and grouped so you can approve each customer in one go.",
        note:"Anything off-card stays in your queue.",
        action:{label:"Show me", ask:"Which rate-card jobs are ready to approve?"}, source:"eureka"},
       {id:"m-storage", who:"Total Recall", at:"Month end", tag:["Scheduled","neutral"],
        title:"Storage billing count at month end",
        text:"16,007 boxes across five storage customers. Counts and retrievals go to Gráinne to check before anything is invoiced.",
        source:"sage"}
     ]},

    {id:"customers", title:"Customers", tab:"Customers", sources:["eureka","portal","totalrecall","navitas"],
     summary:"218 jobs booked for tomorrow so far: 74 by API, 10 on the portal and 134 by email. One new box collection and one urgent retrieval for today.",
     numbers:[
       {label:"Booked for tomorrow", value:"218", delta:"74 by API", tone:"up", note:"Corrán and Faythe send straight into Eureka", source:"eureka",
        spark:[.5,.55,.6,.58,.64,.62,.7,.72,.78]},
       {label:"Box requests open", value:"5", delta:"1 urgent", tone:"down", note:"BX-10482 by 15:00", source:"totalrecall",
        spark:[.4,.35,.45,.4,.5,.42,.48,.55,.62]}
     ],
     items:[
       {id:"s-keane", who:"Sinéad Walsh", org:"Keane Dalton Solicitors", initials:"SW", tint:"#f0c48a", at:"Today", tag:["Urgent","warn"],
        title:"BX-10482 needed by 15:00",
        text:"Asked through the Total Recall portal for box BX-10482 for a client meeting. It's in Store 2, Aisle K, Bay 14, Level 3.",
        note:"Releasing a legal client's box needs your authorisation. Orla has checked Sinéad is on the authorised list.",
        action:{label:"View release", open:"a2"}, sync:{inbox:"retrieval", approval:"a2"}, source:"totalrecall"},
       {id:"s-cch", who:"Majella Power", org:"Copper Coast Housing", initials:"MP", tint:"#a8e0c0", at:"Yesterday", tag:["Booked","ok"],
        title:"24 boxes to collect tomorrow",
        text:"Closed tenancy files for collection and barcoding (RQ-2292). On the local run with Orla and Niall.", source:"totalrecall"},
       {id:"s-corran", who:"Corrán Retail", at:"Overnight", tag:["Matched","ok"],
        title:"CR-77412 docket arrived",
        text:"Rachel Doyle's docket for the Swords store order matched the API job on reference and pallets. It is ready for R02.", source:"eureka"},
       {id:"s-copper", who:"Copper Coast Beverages", at:"06:00", tag:["Heads up","neutral"],
        title:"Tonic batch 11 days from its date",
        text:"They asked to be told at 14 days. WX-303 is open for Paul to send the note.", source:"navitas"}
     ]},

    {id:"operations", title:"Transport, warehouse and records", tab:"Operations", sources:["eureka","navitas","totalrecall","pulse"],
     summary:"24 runs out today with about 528 jobs. For tomorrow, 82 of 218 jobs are ready and 71 aren't on a run yet. The warehouse is at 1,594 of 2,000 pallets.",
     numbers:[
       {label:"Ready for tomorrow", value:"82", delta:"of 218", tone:"down", note:"most waiting on docket copies", source:"eureka",
        spark:[.6,.55,.58,.5,.48,.45,.42,.4,.38]},
       {label:"Pallets stored", value:"1,594", delta:"of 2,000", tone:"up", note:"chilled 231 of 260", source:"navitas",
        spark:[.62,.64,.66,.65,.68,.7,.72,.74,.8]}
     ],
     items:[
       {id:"o-runs", who:"Dispatch", at:"Today", tag:["24 runs","neutral"],
        title:"Today's 24 runs are out",
        text:"About 528 jobs across 45 vehicles: 24 on the road, 19 in the yard and 2 in the workshop.", source:"eureka"},
       {id:"o-packs", who:"Docket", at:"Tomorrow", tag:["Packs","accent"],
        title:"Tomorrow's run packs",
        text:"Nine packs are confirmed printed, six are prepared and nine are still to start. A pack only counts once someone confirms it came off the printer.",
        note:"R07 Kildare is prepared: the Knockmeal loads for Naas and Newbridge, and Faythe's load for Maynooth.", source:"eureka"},
       {id:"o-plan", who:"Run Planner", at:"Tomorrow", tag:["Not on a run","warn"],
        title:"71 of tomorrow's jobs aren't on a run",
        text:"One Eircode doesn't match its town and one delivery window closes before the run gets there.",
        action:{label:"Show me", ask:"Which of tomorrow's jobs aren't on a run yet?"}, source:"eureka"},
       {id:"o-wh", who:"Warehouse", at:"Today", tag:["5 open","neutral"],
        title:"Five warehouse exceptions",
        text:"WX-301 in chilled C2, the Faythe count, the Copper Coast expiry note, a damaged pallet with Ger and a Suirvale pallet in the wrong bay.",
        note:"Navitas stays the record. Pulse raises tasks; it never changes stock.", source:"navitas"}
     ]}
  ],

  /* who = a person key in calendarData.js (CAL_PEOPLE). state: in | free | out | stretched */
  team: {
    summary: "Transport, warehouse, records and accounts all in. Two runs still short a driver for tomorrow.",
    people: [
      {who:"dermot", state:"stretched", note:"Finding drivers for R13 and R20."},
      {who:"paul", state:"in", note:"Faythe's container lands at 09:30."},
      {who:"ger", state:"free", note:"On the chilled floor. Can take WX-301."},
      {who:"orla", state:"in", note:"BX-10482 by 15:00 once you authorise it."},
      {who:"grainne", state:"in", note:"Sage batch of 192 ready to post."}
    ]
  },

  /* Agents overnight: id = an agent in AGENT_DEFS (data.js), mins = the work it did, in minutes */
  agents: [
    {id:"evening", did:"Ran the 17:30 routine: emails cleared, tomorrow's packs started and the day's irregular loads queued.", mins:35},
    {id:"intake", did:"Drafted every booking email as a job and held Blackwater's for weights. Nothing went into Eureka without a person.", mins:40},
    {id:"docket", did:"Prepared docket copies for tomorrow and matched Corrán's docket to CR-77412.", mins:30},
    {id:"pod", did:"Matched yesterday's scanned dockets and held two that need a person.", mins:20},
    {id:"pricing", did:"Lined up comparable jobs for the nine loads waiting on a price.", mins:25}
  ],

  clear: ["every connection", "the ambient and floor stores", "the records store custody log", "today's 24 run sheets"],

  /* The voice note. Written for the ear: numbers the way people say them.
     target = a needs id, an area id, or headline | coming | agents | clear.
     {coming} is spoken from the calendar. Lines for needs already handled are skipped. */
  voice: {
    lang: ["en-IE", "en-GB", "en-AU", "en-US"],
    rate: 1,
    script: [
      {target:"headline", text:"Morning {owner}. Here's your brief for {today}. Three things need you: nine loads still waiting on a price, a warm night in chilled bay C2, and drivers for R13 and R20."},
      {target:"pricing", text:"First, pricing. Nine loads were delivered between three and nine days ago and still have no price, so they can't go to Sage. Blackwater, Tallow, Helvick and Lismore. The comparable jobs are lined up for you."},
      {target:"c2", text:"Second, chilled bay C2. Navitas shows probe C2-3 above five degrees for forty-two minutes overnight, with seventy-one Ardfinnan pallets in the bay. Ardfinnan have nineteen loads going out tomorrow and they ask for temperature records. Nobody has it yet, and Ger is on the chilled floor."},
      {target:"drivers", text:"Third, R13 and R20 have no driver for tomorrow. That's Nenagh, and Clonmel and New Ross. The other twenty-two runs are covered, and Dermot is working on it."},
      {target:"inbox", text:"Your inbox. Blackwater booked six pallets to Athlone with no weights, so a reply asking for them is drafted and waiting. Rachel Doyle at Corrán wants to talk about Christmas runs. Johnny McGrath wants a price on long lengths. And Faythe's container lands at half nine."},
      {target:"messages", text:"On messages. Peadar at Helvick wants the outboard kept upright and offloaded by forklift, and that's on the run sheet. Decies sent the same order twice and no second job was made."},
      {target:"money", text:"On billing. A hundred and ninety-two of yesterday's jobs are priced with their POD and ready for Gráinne's Sage batch. Thirteen wait on a signed docket."},
      {target:"customers", text:"On customers. Two hundred and eighteen jobs are booked for tomorrow so far, seventy-four of them by API. Keane Dalton need box BX-10482 by three o'clock, and that waits for your authorisation. And Copper Coast Housing have twenty-four boxes to collect tomorrow."},
      {target:"operations", text:"On operations. Twenty-four runs are out today. For tomorrow, eighty-two of two hundred and eighteen jobs are ready, and seventy-one aren't on a run yet. Nine packs are printed. The warehouse is at about four in five pallet spaces."},
      {target:"coming", text:"{coming}"},
      {target:"agents", text:"Overnight the agents put in about two and a half hours of work. Bookings drafted, dockets prepared, scans matched and the pricing queue lined up. Nothing was sent without a person."},
      {target:"clear", text:"Everything else checked out: every connection, the ambient and floor stores, the records store and today's run sheets. That's you, {owner}."}
    ]
  }
};
