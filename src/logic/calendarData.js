/* Seed data for Work › Calendar. Re-skin per client like data.js.
   Days are relative, so the demo always opens on a full week:
   - series: repeat on ISO weekdays (1 = Monday ... 7 = Sunday)
   - events: day = days from this week's Monday (negative = earlier weeks)
   - tasks: due = days from today
   People: `me` is the owner (Thomas Kiely), the key the calendar, the brief and the top bar read
   for "mine". `thomas` names him too, for seeds that refer to him by name. The rest are the
   Cappoquin staff TEAM_TODAY and NOTIFY in data.js point at. Each of them has something booked
   every weekday, morning and afternoon, so Team today always shows a next item. */

export const CAL_PEOPLE = {
  me:      {name:"Thomas Kiely", initials:"TK", tint:"var(--accent)"},
  thomas:  {name:"Thomas Kiely", initials:"TK", tint:"var(--accent)"},
  dermot:  {name:"Dermot Flynn", initials:"DF", tint:"#a8e0c0"},
  siobhan: {name:"Siobhán Power", initials:"SP", tint:"#9fd6f0"},
  aisling: {name:"Aisling Ryan", initials:"AR", tint:"#c8b4f0"},
  grainne: {name:"Gráinne Murphy", initials:"GM", tint:"#e6c78a"},
  paul:    {name:"Paul Hennessy", initials:"PH", tint:"#e2a08c"},
  ger:     {name:"Ger Cummins", initials:"GC", tint:"#f0c48a"},
  orla:    {name:"Orla Mulcahy", initials:"OM", tint:"#9fb4ff"},
  niall:   {name:"Niall Coffey", initials:"NC", tint:"#b8e0a0"}
};

/* kind: meeting | call | routine (an agent runs it) | focus (time blocked for work) */
export const CAL_SERIES = [
  /* Agent routines */
  {id:"s-brief", title:"Morning operations briefing", kind:"routine", days:[1,2,3,4,5], start:"07:00", end:"07:30",
   agent:"Operations Briefing", note:"Reads Eureka, Navitas, Total Recall, Sage and the shared inboxes overnight and posts what needs Thomas to Home."},
  {id:"s-report", title:"Weekly operations report", kind:"routine", days:[1], start:"08:00", end:"08:20",
   agent:"Weekly Report", note:"Counts last week from the systems themselves: jobs, runs, PODs still out, pallets and boxes. Counts only, no revenue."},
  {id:"s-pod", title:"POD scan match", kind:"routine", days:[1,2,3,4,5], start:"10:00", end:"10:20",
   agent:"POD", note:"Matches yesterday's scanned dockets to their jobs and holds anything unsure for a person."},
  {id:"s-evening", title:"Evening run", kind:"routine", days:[1,2,3,4,5], start:"17:30", end:"18:00",
   agent:"Evening run", note:"Job Intake clears the afternoon's emails, Docket prepares tomorrow's packs and Pricing queues the day's irregular loads for Thomas."},

  /* Warehouse: Paul and Ger */
  {id:"s-goodsin", title:"Goods-in plan", kind:"meeting", days:[1,2,3,4,5], start:"07:30", end:"07:50",
   who:["paul","ger"], place:"Warehouse office"},
  {id:"s-chilled", title:"Chilled store check", kind:"meeting", days:[1,2,3,4,5], start:"14:00", end:"14:20",
   who:["paul","ger"], place:"Chilled store, C1 to C3"},
  {id:"s-dock", title:"Dock close-out", kind:"meeting", days:[1,2,3,4,5], start:"17:00", end:"17:30",
   who:["paul","ger"], place:"Loading dock"},

  /* Transport: Thomas, Dermot, Siobhán and Aisling */
  {id:"s-standup", title:"Dispatch stand-up", kind:"meeting", days:[1,2,3,4,5], start:"08:15", end:"08:35",
   who:["me","dermot","siobhan","aisling"], place:"Transport office"},
  {id:"s-plan", title:"Tomorrow's run plan", kind:"meeting", days:[1,2,3,4,5], start:"15:30", end:"16:15",
   who:["dermot","siobhan","aisling"], place:"Transport office"},
  {id:"s-packs", title:"Run packs to the printer", kind:"focus", days:[1,2,3,4,5], start:"16:30", end:"17:15",
   who:["siobhan","aisling"], place:"Transport office"},
  {id:"s-yard", title:"Yard check with the workshop", kind:"meeting", days:[1,2,3,4,5], start:"11:30", end:"11:50",
   who:["dermot"], place:"Vehicle yard"},
  {id:"s-eureka", title:"Eureka check-in", kind:"call", days:[2], start:"10:30", end:"11:15",
   who:["me","dermot","siobhan"], meet:true},

  /* Document storage: Orla and Niall */
  {id:"s-records", title:"Records run sheet", kind:"meeting", days:[1,2,3,4,5], start:"08:30", end:"08:50",
   who:["orla","niall"], place:"Records store"},
  {id:"s-retrieval", title:"Retrieval van loading", kind:"meeting", days:[1,2,3,4,5], start:"13:30", end:"14:00",
   who:["orla","niall"], place:"Records store dock"},
  {id:"s-custody", title:"Custody log close-out", kind:"focus", days:[1,2,3,4,5], start:"16:45", end:"17:15",
   who:["orla"], place:"Records store"},

  /* Accounts: Gráinne */
  {id:"s-sage", title:"Sage batch", kind:"focus", days:[1,2,3,4,5], start:"09:30", end:"10:30",
   who:["grainne"], place:"Accounts office"},
  {id:"s-unpriced", title:"Unpriced and POD check", kind:"focus", days:[1,2,3,4,5], start:"15:00", end:"15:45",
   who:["grainne"], place:"Accounts office"},

  /* Thomas */
  {id:"s-walk", title:"Depot walk", kind:"meeting", days:[3], start:"09:00", end:"10:00",
   who:["me","paul","ger"], place:"Dungarvan depot and warehouse"},
  {id:"s-navitas", title:"Navitas check-in", kind:"call", days:[4], start:"10:30", end:"11:15",
   who:["me","paul"], meet:true},
  {id:"s-pricing", title:"Evening pricing", kind:"focus", days:[1,2,3,4], start:"19:45", end:"21:00",
   who:["me"], note:"Irregular loads from the Pricing queue, with comparable jobs beside each one."}
];

export const CAL_EVENTS = [
  {day:-5, title:"Knockmeal Foods account review", kind:"meeting", start:"11:00", end:"12:00", who:["me","dermot"], place:"Transport office"},
  {day:-3, title:"Suirvale stock audit prep", kind:"focus", start:"14:00", end:"15:30", who:["me","paul"], place:"Warehouse office"},
  {day:-2, title:"Decies rate card review", kind:"call", start:"10:00", end:"10:45", who:["me","grainne"], meet:true},
  {day:0, title:"Corrán Christmas runs", kind:"call", start:"11:00", end:"11:45", who:["me","dermot","siobhan"], meet:true},
  {day:0, title:"Driver relief list", kind:"meeting", start:"16:15", end:"16:45", who:["me","dermot"], place:"Transport office"},
  {day:1, title:"Keane Dalton records review", kind:"meeting", start:"12:00", end:"12:45", who:["me","orla"], place:"Records store"},
  {day:1, title:"Faythe container plan", kind:"call", start:"14:30", end:"15:00", who:["me","paul"], meet:true},
  {day:2, title:"Ardfinnan Dairy chilled review", kind:"call", start:"11:30", end:"12:15", who:["me","paul","ger"], meet:true},
  {day:2, title:"Copper Coast Housing box collection", kind:"meeting", start:"14:15", end:"15:15", who:["orla","niall"], place:"Copper Coast Housing"},
  {day:3, title:"Corrán account review", kind:"meeting", start:"12:00", end:"13:00", who:["me","dermot"], place:"Transport office"},
  {day:3, title:"McGrath long lengths pricing", kind:"call", start:"15:45", end:"16:15", who:["me","grainne"], meet:true},
  {day:4, title:"Month-end cut-off with Gráinne", kind:"meeting", start:"14:30", end:"16:00", who:["me","grainne"], place:"Accounts office"},
  {day:4, title:"Weekend cover with Dermot", kind:"call", start:"16:15", end:"16:45", who:["me","dermot"], meet:true},
  {day:7, title:"Christmas run plan", kind:"meeting", start:"10:00", end:"11:30", who:["me","dermot","siobhan","aisling"], place:"Transport office"},
  {day:8, title:"Chilled store probe service", kind:"focus", start:"07:45", end:"09:15", who:["paul","ger"], place:"Chilled store"},
  {day:9, title:"Storage billing check", kind:"call", start:"14:00", end:"15:00", who:["me","grainne","orla"], meet:true},
  {day:11, title:"Copper Coast Beverages quarterly review", kind:"meeting", start:"11:00", end:"12:00", who:["me","paul"], place:"Warehouse office"}
];

/* All-day checklists on the given weekdays. The first one is already ticked on past days. */
export const CAL_CHECKLISTS = [
  {title:"Vehicle walkaround checks", days:[1,2,3,4,5]},
  {title:"Chilled store probe log", days:[1,3,5]},
  {title:"Records store seal check", days:[2,4]}
];

/* Up next. leverage: 1 to 5, how much finishing it moves the business. mins: how long it takes. */
export const CAL_TASKS = [
  {title:"Price the nine loads waiting since last week", due:-1, leverage:5, priority:"High", mins:45},
  {title:"Drivers for R13 and R20 with Dermot", due:0, leverage:5, priority:"High", mins:15},
  {title:"Authorise the BX-10482 release", due:0, leverage:4, priority:"High", mins:5},
  {title:"Assign the C2 temperature reading", due:0, leverage:4, priority:"High", mins:10},
  {title:"Approve the rate-card batches", due:1, leverage:4, priority:"Medium", mins:20},
  {title:"Price McGrath's long lengths", due:1, leverage:3, priority:"Medium", mins:20},
  {title:"Read the Suirvale POD audit pack", due:2, leverage:3, priority:"Medium", mins:30},
  {title:"Corrán Christmas runs proposal", due:3, leverage:4, priority:"Medium", mins:60},
  {title:"Check the Copper Coast tonic expiry note", due:1, leverage:2, priority:"Low", mins:10},
  {title:"Read last week's operations report", due:-2, leverage:2, priority:"Low", mins:20},
  {title:"Christmas relief driver cover", due:6, leverage:3, priority:"Medium", mins:45},
  {title:"Corrán rate card renewal, ends March 2027", due:10, leverage:3, priority:"Low", mins:45}
];
