/* Cappoquin Logistics demo seed. Fictional customers, people and records only.
   A small set of hand-written records carries the stories (CL-4821 by email, CR-77412 by API,
   the Helvick irregular load, the September POD, box BX-10482); around them a deterministic
   generator fills a realistic day of about 528 transport jobs, the warehouse and the archive.
   The same seed always draws the same day. Dates are relative to the moment the app opens. */

import { ago, at, day, dayDiff, fmtTime } from "./time";
import type {
  Box, Customer, Custody, Driver, Inbound, Job, JobDocs, Movement, OpsEvent, OpsState, Place, Pod,
  PriceExample, PrintState, Region, Route, Stock, StoreRequest, Vehicle, WhException, WhOrder, Zone,
} from "./types";

/* ── deterministic random ───────────────────────────────────────────── */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = rng(20021202);
const pick = <T,>(list: readonly T[]) => list[Math.floor(R() * list.length)];
const int = (lo: number, hi: number) => lo + Math.floor(R() * (hi - lo + 1));
function weighted<T>(pairs: [T, number][]): T {
  const total = pairs.reduce((t, p) => t + p[1], 0);
  let x = R() * total;
  for (const [v, w] of pairs) {
    x -= w;
    if (x <= 0) return v;
  }
  return pairs[pairs.length - 1][0];
}
const round = (n: number, to: number) => Math.round(n / to) * to;

/* ── people ─────────────────────────────────────────────────────────── */

export const OWNER_NAME = "Thomas Kiely";

export const STAFF: OpsState["staff"] = [
  { id: "thomas", name: "Thomas Kiely", role: "CEO", team: "office" },
  { id: "dermot", name: "Dermot Flynn", role: "Transport manager", team: "transport" },
  { id: "siobhan", name: "Siobhán Power", role: "Transport administrator", team: "transport" },
  { id: "aisling", name: "Aisling Ryan", role: "Transport administrator", team: "transport" },
  { id: "grainne", name: "Gráinne Murphy", role: "Accounts", team: "finance" },
  { id: "paul", name: "Paul Hennessy", role: "Warehouse manager", team: "warehouse" },
  { id: "ger", name: "Ger Cummins", role: "Warehouse supervisor", team: "warehouse" },
  { id: "orla", name: "Orla Mulcahy", role: "Records supervisor", team: "storage" },
  { id: "niall", name: "Niall Coffey", role: "Records operative", team: "storage" },
];

const DRIVER_NAMES = [
  "Pádraig Hennessy", "Declan Foley", "Ger Power", "Liam Ryan", "Eoin Cummins", "Dara Keating", "Tadhg Flynn",
  "Ciarán Morrissey", "Noel Dunphy", "Barry Whelan", "Kevin Phelan", "Shane Mulcahy", "Colm Sheehan", "Alan Curran",
  "Darren Hickey", "Gavin Moloney", "Niall Bourke", "Rory Cunningham", "Tomás Ó Ceallaigh", "Richie Butler",
  "Stephen Coffey", "Brian Lonergan", "Fergal Quinlan", "Eamon Tobin", "Jimmy Kearney", "Willie Daly",
  "Mossie Fitzgerald", "Conor Walsh", "Seán Brennan", "John Paul Keane", "Aidan Troy", "Mick Heffernan",
];

/* ── customers ──────────────────────────────────────────────────────── */

const card = (local: number, near: number, mid: number, far: number, min: number) => ({ local, near, mid, far, min });

export const CUSTOMERS: Customer[] = [
  {
    id: "knockmeal", name: "Knockmeal Foods Ltd", short: "Knockmeal Foods", sector: "Food manufacturer", town: "Dungarvan",
    accountRef: "KNO001", since: 2009,
    contact: { name: "Úna Breathnach", role: "Logistics coordinator", email: "orders@knockmealfoods.example", phone: "058 41 220" },
    channel: "email", api: "none",
    docket: { required: true, template: "Knockmeal delivery docket", copies: 2, returnPod: true, note: "Two copies of their own docket travel with every load: one stays with the consignee, one comes back signed." },
    pricing: { kind: "template", card: card(34, 38, 44, 49, 70), note: "Regular pallet runs on the 2025 template. Oversize or multi-drop priced by Thomas." },
    divisions: ["transport", "warehouse"],
  },
  {
    id: "corran", name: "Corrán Retail Group", short: "Corrán Retail", sector: "Retail chain, 41 stores", town: "Ballycoolin",
    accountRef: "COR004", since: 2014,
    contact: { name: "Rachel Doyle", role: "Inbound logistics", email: "logistics@corranretail.example", phone: "01 885 4410" },
    channel: "api", api: "live",
    docket: { required: true, template: "Corrán store delivery docket", copies: 2, returnPod: true, note: "Jobs arrive by API without the docket. Their docket follows by email and must travel with the load." },
    pricing: { kind: "rate", card: card(28, 31, 36, 41, 55), note: "Agreed rate card to March 2027, per pallet by zone." },
    divisions: ["transport", "warehouse"],
    portal: "Eureka customer portal",
  },
  {
    id: "faythe", name: "Faythe Home & Garden", short: "Faythe Home & Garden", sector: "Garden centres and online", town: "Wexford",
    accountRef: "FAY002", since: 2017,
    contact: { name: "Kieran Furlong", role: "Supply chain lead", email: "supply@faythehg.example", phone: "053 912 7700" },
    channel: "api", api: "live",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "Electronic POD in Eureka is enough for Faythe." },
    pricing: { kind: "rate", card: card(27, 30, 35, 40, 50), note: "Agreed rate card, reviewed each January." },
    divisions: ["transport", "warehouse"],
    portal: "Eureka customer portal",
  },
  {
    id: "decies", name: "Decies Packaging", short: "Decies Packaging", sector: "Packaging manufacturer", town: "Dungarvan",
    accountRef: "DEC003", since: 2006,
    contact: { name: "Brendan Hearne", role: "Despatch manager", email: "despatch@deciespack.example", phone: "058 23 118" },
    channel: "email+portal", api: "none",
    docket: { required: true, template: "Decies despatch note", copies: 1, returnPod: true, note: "One despatch note, returned signed." },
    pricing: { kind: "rate", card: card(30, 33, 38, 43, 60), note: "Agreed rate per pallet, fuel surcharge in the rate." },
    divisions: ["transport", "warehouse"],
    portal: "Eureka customer portal",
  },
  {
    id: "lismore", name: "Lismore Paper Co.", short: "Lismore Paper", sector: "Paper converter", town: "Lismore",
    accountRef: "LIS007", since: 2011,
    contact: { name: "Gemma Prendergast", role: "Customer service", email: "cs@lismorepaper.example", phone: "058 54 960" },
    channel: "email", api: "none",
    docket: { required: true, template: "Lismore Paper delivery docket", copies: 2, returnPod: true, note: "Customer copy and signed return copy." },
    pricing: { kind: "template", card: card(33, 37, 43, 48, 65), note: "Template by zone, reels over 600 kg priced by Thomas." },
    divisions: ["transport"],
  },
  {
    id: "ardfinnan", name: "Ardfinnan Dairy Co-op", short: "Ardfinnan Dairy", sector: "Dairy co-op", town: "Ardfinnan",
    accountRef: "ARD011", since: 2012,
    contact: { name: "Michael Hogan", role: "Distribution", email: "distribution@ardfinnandairy.example", phone: "052 744 3300" },
    channel: "email", api: "none",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "Electronic POD. Chilled loads need temperature records on request." },
    pricing: { kind: "template", card: card(36, 41, 47, 53, 75), note: "Chilled template by zone." },
    divisions: ["transport", "warehouse"],
  },
  {
    id: "suirvale", name: "Suirvale Healthcare Supplies", short: "Suirvale Healthcare", sector: "Healthcare consumables distributor", town: "Waterford",
    accountRef: "SUI009", since: 2016,
    contact: { name: "Dr. Clodagh Nevin", role: "Operations", email: "ops@suirvalehealth.example", phone: "051 330 870" },
    channel: "api", api: "live",
    docket: { required: true, template: "Suirvale proof of delivery", copies: 1, returnPod: true, note: "Signed paper POD with printed name, kept for audit." },
    pricing: { kind: "rate", card: card(31, 35, 40, 45, 60), note: "Agreed rate, plus a fixed charge for timed deliveries." },
    divisions: ["transport", "warehouse"],
  },
  {
    id: "copper", name: "Copper Coast Beverages", short: "Copper Coast Beverages", sector: "Drinks producer", town: "Bunmahon",
    accountRef: "COP012", since: 2019,
    contact: { name: "Fiona Tobin", role: "Operations manager", email: "ops@coppercoastbev.example", phone: "051 292 410" },
    channel: "email", api: "none",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "Electronic POD." },
    pricing: { kind: "template", card: card(32, 36, 42, 47, 65), note: "Template by zone." },
    divisions: ["transport", "warehouse"],
  },
  {
    id: "mcgrath", name: "McGrath Brothers Hardware", short: "McGrath Hardware", sector: "Builders providers", town: "Clonmel",
    accountRef: "MCG014", since: 2008,
    contact: { name: "Johnny McGrath", role: "Director", email: "yard@mcgrathhardware.example", phone: "052 612 2280" },
    channel: "email", api: "none",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "Electronic POD." },
    pricing: { kind: "template", card: card(32, 36, 42, 47, 60), note: "Template by zone, long lengths priced by Thomas." },
    divisions: ["transport"],
  },
  {
    id: "blackwater", name: "Blackwater Agri Supplies", short: "Blackwater Agri", sector: "Agri merchant", town: "Lismore",
    accountRef: "BLA015", since: 2013,
    contact: { name: "Donal Kearney", role: "Yard manager", email: "yard@blackwateragri.example", phone: "058 53 377" },
    channel: "email", api: "none",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "Electronic POD." },
    pricing: { kind: "quote", note: "Every job priced by Thomas: bulk bags and mixed loads vary." },
    divisions: ["transport"],
  },
  {
    id: "tallow", name: "Tallow Timber Products", short: "Tallow Timber", sector: "Timber and fencing", town: "Tallow",
    accountRef: "TAL016", since: 2015,
    contact: { name: "Eilis Barry", role: "Office manager", email: "office@tallowtimber.example", phone: "058 56 100" },
    channel: "email", api: "none",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "Electronic POD." },
    pricing: { kind: "quote", note: "Lengths and bundles priced by Thomas, job by job." },
    divisions: ["transport"],
  },
  {
    id: "helvick", name: "Helvick Marine Supplies", short: "Helvick Marine", sector: "Marine engines and chandlery", town: "Ring, Dungarvan",
    accountRef: "HEL017", since: 2018,
    contact: { name: "Peadar Ó Faoláin", role: "Owner", email: "sales@helvickmarine.example", phone: "058 46 912" },
    channel: "email", api: "none",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "Electronic POD." },
    pricing: { kind: "quote", note: "Engines, crates and pallets mixed. Priced by Thomas." },
    divisions: ["transport"],
  },
  {
    id: "ringbay", name: "Ring Bay Seafoods", short: "Ring Bay Seafoods", sector: "Seafood processor", town: "Helvick",
    accountRef: "RIN018", since: 2020,
    contact: { name: "Aoibheann Uí Mhurchú", role: "Sales", email: "sales@ringbayseafoods.example", phone: "058 46 330" },
    channel: "email", api: "none",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "Electronic POD, chilled." },
    pricing: { kind: "template", card: card(38, 43, 49, 56, 80), note: "Chilled template." },
    divisions: ["transport"],
  },
  /* document storage customers (Total Recall) */
  {
    id: "keanedalton", name: "Keane Dalton Solicitors LLP", short: "Keane Dalton Solicitors", sector: "Law firm", town: "Waterford",
    accountRef: "KEA021", since: 2010,
    contact: { name: "Sinéad Walsh", role: "Office manager", email: "records@keanedalton.example", phone: "051 870 255" },
    channel: "email", api: "none",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "" },
    pricing: { kind: "rate", note: "Storage per box per month, retrieval fee per box." },
    divisions: ["storage"], boxesHeld: 6412, portal: "Total Recall Envision portal",
  },
  {
    id: "suirside", name: "Suirside Accountants", short: "Suirside Accountants", sector: "Accountancy practice", town: "Carrick-on-Suir",
    accountRef: "SUA022", since: 2015,
    contact: { name: "Ronan Butler", role: "Practice manager", email: "office@suirside.example", phone: "051 640 118" },
    channel: "email", api: "none",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "" },
    pricing: { kind: "rate", note: "Storage per box per month." },
    divisions: ["storage"], boxesHeld: 2980, portal: "Total Recall Envision portal",
  },
  {
    id: "coppercoasthousing", name: "Copper Coast Housing Association", short: "Copper Coast Housing", sector: "Housing association", town: "Tramore",
    accountRef: "CCH023", since: 2017,
    contact: { name: "Majella Power", role: "Records officer", email: "records@cchousing.example", phone: "051 381 600" },
    channel: "email", api: "none",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "" },
    pricing: { kind: "rate", note: "Storage per box per month." },
    divisions: ["storage"], boxesHeld: 4105, portal: "Total Recall Envision portal",
  },
  {
    id: "deise", name: "Déise Engineering Ltd", short: "Déise Engineering", sector: "Precision engineering", town: "Dungarvan",
    accountRef: "DEI024", since: 2021,
    contact: { name: "Alan Cleary", role: "Finance director", email: "finance@deiseeng.example", phone: "058 48 800" },
    channel: "email", api: "none",
    docket: { required: false, template: "", copies: 0, returnPod: false, note: "" },
    pricing: { kind: "rate", note: "Storage per box per month." },
    divisions: ["storage"], boxesHeld: 1870, portal: "Total Recall Envision portal",
  },
];
CUSTOMERS.find((c) => c.id === "knockmeal")!.boxesHeld = 640;
CUSTOMERS.find((c) => c.id === "knockmeal")!.divisions.push("storage");

const C = (id: string) => CUSTOMERS.find((c) => c.id === id)!;

/* ── geography ──────────────────────────────────────────────────────── */

export const BAND: Record<Region, "local" | "near" | "mid" | "far"> = {
  Local: "local", "South East": "near", Cork: "near", Kerry: "mid", Limerick: "mid", Midlands: "mid", Kildare: "mid",
  Galway: "far", "Dublin North": "far", "Dublin South": "far", "North West": "far",
};

const TOWNS: Record<Region, [string, string][]> = {
  Local: [["Dungarvan", "Waterford"], ["Cappoquin", "Waterford"], ["Lismore", "Waterford"], ["Youghal", "Cork"], ["Tramore", "Waterford"]],
  "South East": [["Waterford", "Waterford"], ["Kilkenny", "Kilkenny"], ["Wexford", "Wexford"], ["Carlow", "Carlow"], ["Clonmel", "Tipperary"], ["New Ross", "Wexford"]],
  Cork: [["Cork", "Cork"], ["Little Island", "Cork"], ["Ringaskiddy", "Cork"], ["Midleton", "Cork"], ["Mitchelstown", "Cork"]],
  Kerry: [["Tralee", "Kerry"], ["Killarney", "Kerry"]],
  Limerick: [["Limerick", "Limerick"], ["Shannon", "Clare"], ["Ennis", "Clare"], ["Nenagh", "Tipperary"]],
  Galway: [["Galway", "Galway"], ["Oranmore", "Galway"], ["Athenry", "Galway"], ["Tuam", "Galway"]],
  Midlands: [["Athlone", "Westmeath"], ["Tullamore", "Offaly"], ["Portlaoise", "Laois"], ["Mullingar", "Westmeath"]],
  Kildare: [["Naas", "Kildare"], ["Newbridge", "Kildare"], ["Kildare", "Kildare"], ["Maynooth", "Kildare"]],
  "Dublin North": [["Ballycoolin", "Dublin"], ["Swords", "Dublin"], ["Blanchardstown", "Dublin"], ["Finglas", "Dublin"]],
  "Dublin South": [["Tallaght", "Dublin"], ["Citywest", "Dublin"], ["Sandyford", "Dublin"], ["Clondalkin", "Dublin"]],
  "North West": [["Sligo", "Sligo"], ["Letterkenny", "Donegal"]],
};

const REGION_W: [Region, number][] = [
  ["Dublin North", 12], ["Dublin South", 12], ["Kildare", 8], ["Cork", 12], ["Limerick", 8], ["Galway", 7],
  ["Midlands", 8], ["South East", 14], ["Local", 10], ["Kerry", 5], ["North West", 4],
];

const SURNAMES = ["Kerrigan", "Moloney", "Daly", "Hayes", "Gleeson", "Brophy", "Costigan", "Dineen", "Fahy", "Garvey", "Hanrahan",
  "Kinsella", "Lacey", "Mangan", "Nolan", "Ormonde", "Prior", "Quirke", "Ronayne", "Scully", "Tierney", "Vaughan", "Whelan",
  "Bergin", "Carey", "Delaney", "Egan", "Feeney", "Grogan", "Hurley", "Joyce", "Kirwan", "Lynam", "McEvoy", "Naughton"];
const KINDS = ["Wholesale", "Distribution", "Cash & Carry", "Builders Providers", "Foodservice", "Trade Centre", "Stores", "Supplies"];

function consignee(region: Region): Place {
  const [town, county] = pick(TOWNS[region]);
  return {
    name: pick(SURNAMES) + " " + pick(KINDS),
    line: (R() < 0.6 ? "Unit " + int(1, 42) + ", " + town + " Business Park" : int(2, 160) + " Main Street"),
    town, county,
  };
}

export const DEPOT: Place = { name: "Cappoquin Logistics, Dungarvan warehouse", line: "Shandon Industrial Estate", town: "Dungarvan", county: "Waterford" };

const SITES: Record<string, Place> = {
  knockmeal: { name: "Knockmeal Foods Ltd", line: "Ballinamuck West", town: "Dungarvan", county: "Waterford" },
  corran: DEPOT,
  faythe: DEPOT,
  decies: { name: "Decies Packaging", line: "Duckspool Road", town: "Dungarvan", county: "Waterford" },
  lismore: { name: "Lismore Paper Co.", line: "Ballyrafter Mills", town: "Lismore", county: "Waterford" },
  ardfinnan: DEPOT,
  suirvale: { name: "Suirvale Healthcare Supplies", line: "Unit 4, Butlerstown Business Park", town: "Waterford", county: "Waterford" },
  copper: DEPOT,
  mcgrath: { name: "McGrath Brothers Hardware", line: "Cashel Road", town: "Clonmel", county: "Tipperary" },
  blackwater: { name: "Blackwater Agri Supplies", line: "Ballyduff Road", town: "Lismore", county: "Waterford" },
  tallow: { name: "Tallow Timber Products", line: "Mill Road", town: "Tallow", county: "Waterford" },
  helvick: { name: "Helvick Marine Supplies", line: "Helvick Pier Road, Ring", town: "Dungarvan", county: "Waterford" },
  ringbay: { name: "Ring Bay Seafoods", line: "Helvick Harbour", town: "Dungarvan", county: "Waterford" },
};

const TRANSPORT_W: [string, number][] = [
  ["corran", 18], ["faythe", 12], ["knockmeal", 10], ["decies", 9], ["lismore", 8], ["ardfinnan", 8], ["suirvale", 7],
  ["copper", 6], ["mcgrath", 6], ["blackwater", 5], ["tallow", 4], ["helvick", 3], ["ringbay", 4],
];

const REF_PREFIX: Record<string, string> = {
  knockmeal: "KF-", corran: "CR-", faythe: "FH-", decies: "DP-", lismore: "LP-", ardfinnan: "AD-", suirvale: "SV-",
  copper: "CC-", mcgrath: "MB-", blackwater: "BA-", tallow: "TT-", helvick: "HM-", ringbay: "RB-",
};

const EXTRAS = [
  ["1 × crated outboard engine, 240 kg", 240], ["6 × 4.8 m fence posts bundle, 180 kg", 180], ["1 × oversize reel, 410 kg", 410],
  ["2 × loose drums, 160 kg", 160], ["1 × boxed water tank, 95 kg", 95], ["3 × long lengths 6.2 m, 220 kg", 220],
] as const;

/* ── pricing model (illustrative, used for the seed's history) ────────── */

const BASE = { local: 55, near: 75, mid: 95, far: 112 };
const PER_PALLET = { local: 14, near: 18, mid: 22, far: 24 };

export function modelPrice(region: Region, pallets: number, weightKg: number, extras: boolean) {
  const b = BAND[region];
  let p = BASE[b] + PER_PALLET[b] * pallets;
  if (weightKg / Math.max(1, pallets) > 600) p += 12 * pallets;
  if (extras) p += 32;
  return p;
}

export function rateFor(c: Customer, region: Region, pallets: number): number | null {
  if (!c.pricing.card) return null;
  const cardv = c.pricing.card;
  return Math.max(cardv.min, cardv[BAND[region]] * pallets);
}

/* ── fleet ──────────────────────────────────────────────────────────── */

const VEHICLES: Vehicle[] = [];
{
  const kinds: [Vehicle["kind"], number, number, number][] = [
    ["Artic 13.6m", 16, 26, 24000], ["Rigid 18t", 14, 16, 9000], ["Rigid 12t", 9, 12, 6000], ["Van 3.5t", 6, 4, 1100],
  ];
  let n = 1;
  for (const [kind, count, palletCap, weightCap] of kinds) {
    for (let i = 0; i < count; i++) {
      const yr = pick(["191", "201", "212", "222", "231", "241", "242"]);
      VEHICLES.push({
        id: "V" + String(n).padStart(2, "0"), reg: yr + "-WD-" + int(120, 4980), kind, palletCap, weightCap,
        tailLift: kind !== "Artic 13.6m" || R() < 0.3, status: "yard",
      });
      n++;
    }
  }
}
const DRIVERS: Driver[] = DRIVER_NAMES.map((name, i) => ({ id: "D" + String(i + 1).padStart(2, "0"), name, phone: "087 " + int(100, 999) + " " + int(1000, 9999) }));

/* Route plan: the same 24 runs every weekday; today's are out, tomorrow's are being planned. */
const RUNS: [string, string, Region, Vehicle["kind"]][] = [
  ["R01", "Dublin North · Ballycoolin, Finglas", "Dublin North", "Artic 13.6m"],
  ["R02", "Dublin North · Swords, Blanchardstown", "Dublin North", "Artic 13.6m"],
  ["R03", "Dublin North · city drops", "Dublin North", "Rigid 18t"],
  ["R04", "Dublin South · Citywest, Clondalkin", "Dublin South", "Artic 13.6m"],
  ["R05", "Dublin South · Tallaght", "Dublin South", "Artic 13.6m"],
  ["R06", "Dublin South · Sandyford", "Dublin South", "Rigid 18t"],
  ["R07", "Kildare · Naas, Newbridge", "Kildare", "Rigid 18t"],
  ["R08", "Kildare · Maynooth, Kildare town", "Kildare", "Rigid 18t"],
  ["R09", "Cork · Little Island, city", "Cork", "Artic 13.6m"],
  ["R10", "Cork · Ringaskiddy, Midleton", "Cork", "Artic 13.6m"],
  ["R11", "Cork · north county", "Cork", "Rigid 18t"],
  ["R12", "Limerick · city, Shannon, Ennis", "Limerick", "Artic 13.6m"],
  ["R13", "Limerick · Nenagh", "Limerick", "Rigid 18t"],
  ["R14", "Galway · city, Oranmore", "Galway", "Artic 13.6m"],
  ["R15", "Galway · Athenry, Tuam", "Galway", "Rigid 18t"],
  ["R16", "Midlands · Athlone, Mullingar", "Midlands", "Artic 13.6m"],
  ["R17", "Midlands · Portlaoise, Tullamore", "Midlands", "Rigid 18t"],
  ["R18", "South East · Waterford, Wexford", "South East", "Artic 13.6m"],
  ["R19", "South East · Kilkenny, Carlow", "South East", "Rigid 18t"],
  ["R20", "South East · Clonmel, New Ross", "South East", "Rigid 18t"],
  ["R21", "Local · Dungarvan, Cappoquin", "Local", "Rigid 12t"],
  ["R22", "Local · Youghal, Tramore", "Local", "Rigid 12t"],
  ["R23", "Kerry · Tralee, Killarney", "Kerry", "Artic 13.6m"],
  ["R24", "North West · Sligo, Letterkenny", "North West", "Artic 13.6m"],
];

const ROUTES: Route[] = [];
{
  const used = new Set<string>();
  const vehicleFor = (kind: Vehicle["kind"]) => {
    const v = VEHICLES.find((x) => x.kind === kind && !used.has(x.id))!;
    used.add(v.id);
    return v;
  };
  const assigned = RUNS.map(([, , , kind]) => vehicleFor(kind));
  RUNS.forEach(([code, name, region], i) => {
    // Today's runs are out on the road.
    ROUTES.push({
      id: day(0) + ":" + code, code, name, region, date: day(0), vehicleId: assigned[i].id, driverId: DRIVERS[i].id,
      depart: ["05:00", "05:15", "05:30", "05:45", "06:00"][i % 5], pack: "printed", packAt: at(-1, "16:40"), released: true,
    });
  });
  RUNS.forEach(([code, name, region], i) => {
    // Tomorrow: two runs still need a driver; packs are at different stages.
    // R07 is prepared, like its Knockmeal dockets, so CL-4821 joins a pack that has not been printed yet.
    const pack: PrintState = code === "R07" ? "prepared" : i < 9 ? "printed" : i < 15 ? "prepared" : "none";
    ROUTES.push({
      id: day(1) + ":" + code, code, name, region, date: day(1), vehicleId: assigned[i].id,
      driverId: code === "R13" || code === "R20" ? undefined : DRIVERS[(i + 3) % DRIVERS.length].id,
      depart: ["05:00", "05:15", "05:30", "05:45", "06:00"][i % 5], pack, packAt: pack === "none" ? undefined : ago(int(30, 200)),
      released: false,
    });
  });
  for (const v of VEHICLES) v.status = used.has(v.id) ? "out" : R() < 0.12 ? "workshop" : "yard";
}

/* ── jobs ───────────────────────────────────────────────────────────── */

let JOB_N = 258100;
let EUR_N = 773400;
const nextJobId = () => "PJ-" + JOB_N++;
const nextEureka = () => "E" + EUR_N++;

function docsFor(c: Customer, print: PrintState, received = true): JobDocs {
  if (!c.docket.required) return { required: false, copies: 0, original: false, customerCopy: false, returnCopy: false, print: "none" };
  const prepared = print !== "none";
  return {
    required: true, copies: c.docket.copies, original: received,
    customerCopy: received && prepared, returnCopy: received && prepared && c.docket.returnPod, print: received ? print : "none",
    file: received ? c.docket.template.replace(/ /g, "_") + ".pdf" : undefined,
  };
}

function lightJob(opts: {
  customerId?: string; region?: Region; date: string; status: Job["status"]; receivedMin: number;
  deliveredAt?: string; routeId?: string; print?: PrintState; pallets?: number;
}): Job {
  const cid = opts.customerId || weighted(TRANSPORT_W);
  const c = C(cid);
  const region = opts.region || weighted(REGION_W);
  const pallets = opts.pallets ?? weighted([[1, 26], [2, 24], [3, 17], [4, 11], [5, 7], [6, 6], [8, 5], [10, 2], [12, 2]]);
  const perPallet = round(int(160, 720), 10);
  const irregularPick = c.pricing.kind === "quote" || ((c.pricing.kind === "template") && R() < 0.16);
  const hasExtras = irregularPick && R() < 0.55;
  const extra = hasExtras ? pick(EXTRAS) : null;
  const weightKg = pallets * perPallet + (extra ? extra[1] : 0);
  const source: Job["source"] = c.channel === "api" ? "api" : c.channel === "email+portal" ? (R() < 0.5 ? "portal" : "email") : "email";
  const prefix = REF_PREFIX[cid] || "CL-";
  return {
    id: nextJobId(), eurekaId: nextEureka(), customerId: cid, ref: prefix + int(10000, 99999), source,
    receivedAt: ago(opts.receivedMin), collection: SITES[cid] || DEPOT, delivery: consignee(region), region, date: opts.date,
    window: R() < 0.25 ? pick(["08:00 to 12:00", "Before 10:00", "AM only", "12:00 to 16:00"]) : undefined,
    pallets, dims: R() < 0.7 ? "1,200 × 1,000 mm" : "1,200 × 800 mm", heightMm: round(int(900, 1800), 50), weightKg,
    extras: extra ? extra[0] : undefined, extraKg: extra ? extra[1] : undefined,
    instructions: R() < 0.2 ? pick(["Tail-lift required", "Call 30 min before arrival", "Goods in closes 14:00", "Site has forklift"]) : undefined,
    docs: docsFor(c, opts.print || "none"),
    routeId: opts.routeId, status: opts.status, deliveredAt: opts.deliveredAt,
    pod: "na", irregular: irregularPick, exceptions: [], history: [],
  };
}

const JOBS: Job[] = [];
const PODS: Pod[] = [];
let POD_N = 41200;

/* Rich records first, so their ids read cleanly. */

// Hero C: Corrán order created by API this morning, docket not yet received.
const corranApi: Job = {
  id: nextJobId(), eurekaId: nextEureka(), customerId: "corran", ref: "CR-77412", source: "api", receivedAt: ago(214),
  collection: DEPOT, delivery: { name: "Corrán Retail, Swords store", line: "Airside Retail Park", town: "Swords", county: "Dublin", eircode: "K67 X2P4" },
  region: "Dublin North", date: day(1), window: "06:00 to 10:00", pallets: 4, dims: "1,200 × 1,000 mm", heightMm: 1600, weightKg: 1480,
  instructions: "Store delivery bay 2. Docket to be signed by duty manager.",
  docs: { required: true, copies: 2, original: false, customerCopy: false, returnCopy: false, print: "none" },
  routeId: day(1) + ":R02", status: "planned", pod: "na", irregular: false, exceptions: ["Customer docket not received"], rich: true,
  history: [
    { at: ago(214), text: "Created in Eureka by Corrán's API (order CR-77412)", sys: "api" },
    { at: ago(213), text: "Planned onto R02 Dublin North", sys: "eureka" },
    { at: ago(120), text: "Docket Agent flagged it: Corrán's docket has not arrived", sys: "pulse", by: "Docket Agent" },
  ],
};
JOBS.push(corranApi);

// Duplicate case: Decies booked this via the portal yesterday; the same order arrives again by email today.
const deciesBooked: Job = {
  id: nextJobId(), eurekaId: nextEureka(), customerId: "decies", ref: "DP-55120", source: "portal", receivedAt: at(-1, "15:42"),
  collection: SITES.decies, delivery: { name: "Moloney Foodservice", line: "Unit 12, Racecourse Business Park", town: "Limerick", county: "Limerick" },
  region: "Limerick", date: day(1), pallets: 6, dims: "1,200 × 1,000 mm", heightMm: 1500, weightKg: 1320,
  docs: { required: true, copies: 1, original: true, customerCopy: true, returnCopy: true, print: "prepared", file: "Decies_despatch_note_DP-55120.pdf" },
  routeId: day(1) + ":R12", status: "planned", pod: "na", irregular: false, exceptions: [], rich: true,
  history: [
    { at: at(-1, "15:42"), text: "Booked by Decies through the Eureka customer portal", sys: "portal" },
    { at: at(-1, "16:05"), text: "Planned onto R12 Limerick", sys: "eureka" },
  ],
};
JOBS.push(deciesBooked);

// Knockmeal loads already on R07 tomorrow, so CL-4821 has company on the Kildare run.
const r07 = day(1) + ":R07";
const knockR07: Job[] = [
  { ref: "KF-30744", name: "Daly Foodservice", line: "Unit 3, Newhall Retail Park", town: "Naas", pallets: 4, kg: 1520 },
  { ref: "KF-30751", name: "Brophy Cash & Carry", line: "Athgarvan Road", town: "Newbridge", pallets: 2, kg: 640 },
].map((r) => ({
  id: nextJobId(), eurekaId: nextEureka(), customerId: "knockmeal", ref: r.ref, source: "email" as const, receivedAt: at(-1, "11:20"),
  collection: SITES.knockmeal, delivery: { name: r.name, line: r.line, town: r.town, county: "Kildare" }, region: "Kildare" as Region,
  date: day(1), window: "08:00 to 12:00", pallets: r.pallets, dims: "1,200 × 1,000 mm", heightMm: 1450, weightKg: r.kg,
  docs: { required: true, copies: 2, original: true, customerCopy: true, returnCopy: true, print: "prepared" as PrintState, file: "Knockmeal_docket_" + r.ref + ".pdf" },
  routeId: r07, status: "planned" as const, pod: "na" as const, irregular: false, exceptions: [], rich: true,
  history: [{ at: at(-1, "11:20"), text: "Keyed into Eureka from Knockmeal's email", sys: "eureka" as const, by: "Siobhán Power" }],
}));
JOBS.push(...knockR07);

// Hero B: the irregular Helvick load delivered this afternoon, first in Thomas's pricing queue.
const helvickB: Job = {
  id: nextJobId(), eurekaId: nextEureka(), customerId: "helvick", ref: "HM-2207", source: "email", receivedAt: at(-1, "10:05"),
  collection: SITES.helvick, delivery: { name: "Liffey Boats & Engines", line: "Unit 9, Green Road Business Park", town: "Newbridge", county: "Kildare" },
  region: "Kildare", date: day(0), pallets: 2, dims: "1,200 × 1,000 mm", heightMm: 1300, weightKg: 940,
  extras: "1 × crated outboard engine, 1,900 × 800 × 1,300 mm, 240 kg", extraKg: 240,
  instructions: "Crate must travel upright. Forklift on site.",
  docs: { required: false, copies: 0, original: false, customerCopy: false, returnCopy: false, print: "none" },
  routeId: day(0) + ":R07", status: "delivered", deliveredAt: ago(160), recipient: "Ollie Kinsella", pod: "attached",
  irregular: true, exceptions: [], rich: true,
  history: [
    { at: at(-1, "10:05"), text: "Keyed into Eureka from Helvick's email", sys: "eureka", by: "Aisling Ryan" },
    { at: ago(160), text: "Delivered, electronic POD signed by Ollie Kinsella", sys: "eureka" },
    { at: ago(150), text: "Pricing Agent: irregular load, no template fits. Waiting for Thomas", sys: "pulse", by: "Pricing Agent" },
  ],
};
JOBS.push(helvickB);
PODS.push({ id: "POD-" + POD_N++, jobId: helvickB.id, kind: "electronic", stage: "attached", attachedAt: ago(160),
  read: { recipient: "Ollie Kinsella", signedAt: ago(160), ref: "HM-2207", pallets: 2, condition: "No damage noted", conf: "high" } });
helvickB.podId = PODS[PODS.length - 1].id;

// Hero D: a Lismore Paper delivery to Galway three months ago, signed docket on file.
const histD: Job = {
  id: "PJ-241876", eurekaId: "E751093", customerId: "lismore", ref: "LP-60318", source: "email", receivedAt: at(-93, "09:14"),
  collection: SITES.lismore, delivery: { name: "Geraghty Print Finishers", line: "Unit 14, Ballybrit Business Park", town: "Galway", county: "Galway", eircode: "H91 K2T8" },
  region: "Galway", date: day(-91), window: "08:00 to 12:00", pallets: 5, dims: "1,200 × 1,000 mm", heightMm: 1400, weightKg: 2650,
  docs: { required: true, copies: 2, original: true, customerCopy: true, returnCopy: true, print: "printed", file: "Lismore_Paper_delivery_docket_LP-60318.pdf" },
  routeId: undefined, status: "delivered", deliveredAt: at(-91, "10:47"), recipient: "Maura Geraghty", pod: "attached",
  irregular: false, price: { amount: 245, method: "template", by: "Thomas Kiely", at: at(-91, "20:10") },
  invoiced: { at: at(-88, "09:00"), batch: "SG-2209" }, exceptions: [], rich: true,
  history: [
    { at: at(-93, "09:14"), text: "Keyed into Eureka from Lismore Paper's email", sys: "eureka", by: "Siobhán Power" },
    { at: at(-91, "10:47"), text: "Delivered to Geraghty Print Finishers, signed by Maura Geraghty", sys: "eureka" },
    { at: at(-90, "08:32"), text: "Signed return docket scanned and attached", sys: "pulse", by: "Aisling Ryan" },
    { at: at(-88, "09:00"), text: "Invoiced through Sage batch SG-2209", sys: "sage" },
  ],
};
JOBS.push(histD);
PODS.push({ id: "POD-38877", jobId: histD.id, kind: "paper", stage: "attached", scan: "LP-60318_signed_docket.pdf", pages: 1,
  scannedAt: at(-90, "08:32"), scannedBy: "Aisling Ryan", attachedAt: at(-90, "08:33"),
  read: { recipient: "Maura Geraghty", signedAt: at(-91, "10:47"), ref: "LP-60318", pallets: 5, condition: "Received in good order", conf: "high" } });
histD.podId = "POD-38877";

/* Today's run: 214 delivered, 96 out on the road, 218 for tomorrow (the hand-written ones included). */
const todayRoutes = ROUTES.filter((r) => r.date === day(0));
const tomorrowRoutes = ROUTES.filter((r) => r.date === day(1));
const routeIn = (list: Route[], region: Region) => {
  const opts = list.filter((r) => r.region === region);
  return opts[Math.floor(R() * opts.length)];
};

const deliveredToday = JOBS.filter((j) => j.date === day(0) && j.status === "delivered").length; // the Helvick load
for (let i = 0; i < 214 - deliveredToday; i++) {
  const region = weighted(REGION_W);
  const route = routeIn(todayRoutes, region);
  const j = lightJob({ region, date: day(0), status: "delivered", receivedMin: int(1500, 2900), routeId: route.id, print: "printed", deliveredAt: ago(int(15, 420)) });
  j.recipient = pick(["J. Moloney", "A. Kirwan", "P. Daly", "S. Hayes", "M. Gleeson", "R. Prior", "T. Scully", "K. Fahy", "D. Lacey", "N. Egan"]);
  JOBS.push(j);
}
for (let i = 0; i < 96; i++) {
  const region = weighted(REGION_W);
  const route = routeIn(todayRoutes, region);
  JOBS.push(lightJob({ region, date: day(0), status: "out", receivedMin: int(1500, 2900), routeId: route.id, print: "printed" }));
}
{
  const already = JOBS.filter((j) => j.date === day(1)).length;
  for (let i = 0; i < 218 - already; i++) {
    const region = weighted(REGION_W);
    JOBS.push(lightJob({ region, date: day(1), status: "booked", receivedMin: int(20, 1300) }));
  }
}

/* Allocate tomorrow's jobs to runs within capacity; about two dozen stay for Dermot and Thomas. */
{
  const vehicle = (r: Route) => VEHICLES.find((v) => v.id === r.vehicleId)!;
  const load = new Map<string, { p: number; kg: number }>();
  const add = (r: string, j: Job) => {
    const l = load.get(r) || { p: 0, kg: 0 };
    load.set(r, { p: l.p + j.pallets, kg: l.kg + (j.weightKg || 0) });
  };
  for (const j of JOBS.filter((x) => x.date === day(1) && x.routeId)) add(j.routeId!, j);
  const pending = JOBS.filter((x) => x.date === day(1) && !x.routeId);
  let left = 0;
  pending.forEach((j, i) => {
    if (i % 9 === 4 && left < 22) { left++; return; }
    const opts = tomorrowRoutes.filter((r) => r.region === j.region)
      .filter((r) => { const l = load.get(r.id) || { p: 0, kg: 0 }; const v = vehicle(r);
        // R07 keeps room for CL-4821, which arrives by email this morning.
        const cap = r.code === "R07" ? 10 : v.palletCap - 2;
        return l.p + j.pallets <= cap && l.kg + (j.weightKg || 0) <= v.weightCap * 0.9; });
    if (!opts.length) return;
    const r = opts[Math.floor(R() * opts.length)];
    j.routeId = r.id;
    j.status = "planned";
    add(r.id, j);
  });
  // Every job on a run takes the run's pack state.
  for (const j of JOBS.filter((x) => x.date === day(1))) {
    const r = tomorrowRoutes.find((x) => x.id === j.routeId);
    const c = C(j.customerId);
    if (!c.docket.required || j.rich) continue;
    j.docs = docsFor(c, r ? r.pack : "none");
  }
  // Stop order along each run.
  for (const r of ROUTES) {
    JOBS.filter((j) => j.routeId === r.id).forEach((j, i) => { j.stop = i + 1; });
  }
}

/* A few of tomorrow's jobs carry real problems for the exceptions view. */
{
  const tom = JOBS.filter((j) => j.date === day(1) && !j.rich);
  const noDocket = tom.filter((j) => j.docs.required && j.customerId !== "corran").slice(3, 5);
  for (const j of noDocket) {
    j.docs = { ...j.docs, original: false, customerCopy: false, returnCopy: false, print: "none", file: undefined };
    j.exceptions.push("Customer docket not received");
  }
  const addr = tom.filter((j) => !j.docs.required)[7];
  if (addr) { addr.exceptions.push("Delivery address needs a check: Eircode does not match town"); }
  const window = tom.filter((j) => j.routeId && !j.docs.required)[11];
  if (window) { window.window = "Before 07:00"; window.exceptions.push("Delivery window before the run reaches the area"); }
}

/* Pricing on today's deliveries: nothing priced yet; Thomas prices in the evening. */

/* Yesterday: delivered, priced last night, most invoiced or ready. */
for (let i = 0; i < 205; i++) {
  const region = weighted(REGION_W);
  const j = lightJob({ region, date: day(-1), status: "delivered", receivedMin: int(2900, 4300), print: "printed", deliveredAt: at(-1, pick(["08:12", "09:40", "10:55", "11:30", "12:48", "13:20", "14:05", "15:33", "16:10"])) });
  const c = C(j.customerId);
  const amount = j.irregular || c.pricing.kind === "quote"
    ? round(modelPrice(region, j.pallets, j.weightKg || 0, !!j.extras) * (0.92 + R() * 0.16), 5)
    : rateFor(c, region, j.pallets) ?? round(modelPrice(region, j.pallets, j.weightKg || 0, false), 5);
  j.price = { amount, method: j.irregular ? pick(["typed", "suggested"] as const) : c.pricing.kind === "rate" ? "rate" : "template", by: "Thomas Kiely", at: at(-1, pick(["19:40", "20:15", "21:05", "21:50"])) };
  j.recipient = pick(["J. Moloney", "A. Kirwan", "P. Daly", "S. Hayes", "M. Gleeson", "R. Prior"]);
  JOBS.push(j);
}

/* Older deliveries that still have no price: the revenue the business is waiting on. */
for (let i = 0; i < 9; i++) {
  const d = -int(3, 9);
  const j = lightJob({ customerId: pick(["blackwater", "tallow", "helvick", "lismore", "mcgrath"]), date: day(d), status: "delivered", receivedMin: (2 - d) * 1440, print: "printed", deliveredAt: at(d, pick(["09:20", "11:05", "13:40", "15:15"])) });
  j.irregular = true;
  j.recipient = pick(["S. Hayes", "M. Gleeson", "R. Prior", "T. Scully"]);
  JOBS.push(j);
}

/* The archive: deliveries over the last four months with their PODs, for search. */
for (let i = 0; i < 64; i++) {
  const d = -int(4, 125);
  const j = lightJob({ customerId: pick(["knockmeal", "corran", "lismore", "suirvale", "decies", "knockmeal", "corran"]), date: day(d), status: "delivered", receivedMin: (2 - d) * 1440, print: "printed", deliveredAt: at(d, pick(["08:40", "10:15", "11:52", "13:08", "14:44"])) });
  const c = C(j.customerId);
  j.price = { amount: rateFor(c, j.region, j.pallets) ?? round(modelPrice(j.region, j.pallets, j.weightKg || 0, false), 5), method: c.pricing.kind === "rate" ? "rate" : "template", by: "Thomas Kiely", at: at(d, "20:30") };
  j.invoiced = { at: at(d + 3, "09:00"), batch: "SG-" + (2300 + Math.floor((125 + d) / 7)) };
  j.recipient = pick(["J. Moloney", "A. Kirwan", "P. Daly", "S. Hayes", "M. Gleeson", "R. Prior", "T. Scully", "K. Fahy"]);
  JOBS.push(j);
}

/* PODs for every delivered job: paper for customers who need their own docket back, electronic for the rest. */
{
  const delivered = JOBS.filter((j) => j.status === "delivered" && !j.podId);
  let awaitingLeft = 0;
  for (const j of delivered) {
    const c = C(j.customerId);
    const paper = c.docket.required && c.docket.returnPod;
    const today = j.date === day(0);
    const yesterday = j.date === day(-1);
    const id = "POD-" + POD_N++;
    if (!paper) {
      PODS.push({ id, jobId: j.id, kind: "electronic", stage: "attached", attachedAt: j.deliveredAt,
        read: { recipient: j.recipient || "Signed", signedAt: j.deliveredAt || "", ref: j.ref, pallets: j.pallets, condition: "No damage noted", conf: "high" } });
      j.pod = "attached";
    } else if (today && R() < 0.62) {
      PODS.push({ id, jobId: j.id, kind: "paper", stage: "awaiting" });
      j.pod = "awaiting";
      awaitingLeft++;
    } else if (yesterday && R() < 0.12) {
      // Drivers back yesterday evening; a handful of signed dockets never came in.
      PODS.push({ id, jobId: j.id, kind: "paper", stage: "awaiting" });
      j.pod = "awaiting";
    } else {
      PODS.push({ id, jobId: j.id, kind: "paper", stage: "attached", scan: j.ref + "_signed_docket.pdf", pages: 1,
        scannedAt: j.deliveredAt, scannedBy: pick(["Aisling Ryan", "Siobhán Power"]), attachedAt: j.deliveredAt,
        read: { recipient: j.recipient || "Signed", signedAt: j.deliveredAt || "", ref: j.ref, pallets: j.pallets, condition: "Received in good order", conf: "high" } });
      j.pod = "attached";
    }
    j.podId = id;
  }
  void awaitingLeft;
}

/* Paper PODs scanned today that need a look, and two that went wrong. */
{
  const todayPaper = JOBS.filter((j) => j.date === day(0) && j.pod === "awaiting");
  // Ardfinnan-style review: scanned, read, waiting to be attached.
  const scanned = todayPaper.slice(0, 3);
  scanned.forEach((j, i) => {
    const p = PODS.find((x) => x.id === j.podId)!;
    p.stage = "scanned"; p.scan = "Scan_" + (4471 + i) + ".pdf"; p.pages = 1; p.scannedAt = ago(35 - i * 9); p.scannedBy = "Aisling Ryan";
    p.read = { recipient: j.recipient || "P. Daly", signedAt: j.deliveredAt || ago(200), ref: j.ref, pallets: j.pallets, condition: i === 1 ? "1 pallet wrap torn, goods intact" : "Received in good order", conf: i === 1 ? "check" : "high" };
    j.pod = "received";
  });
  const wrong = todayPaper.slice(3, 5);
  wrong[0] && (() => {
    const j = wrong[0];
    const p = PODS.find((x) => x.id === j.podId)!;
    p.stage = "exception"; p.scan = "Scan_4479.pdf"; p.pages = 1; p.scannedAt = ago(52); p.scannedBy = "Siobhán Power";
    p.exception = "Signed, but no printed name. The customer requires one for audit.";
    p.read = { recipient: "Signature only", signedAt: j.deliveredAt || ago(240), ref: j.ref, pallets: j.pallets, condition: "Received", conf: "check" };
    j.pod = "exception";
  })();
  wrong[1] && (() => {
    const j = wrong[1];
    const p = PODS.find((x) => x.id === j.podId)!;
    p.stage = "exception"; p.scan = "Scan_4482.pdf"; p.pages = 1; p.scannedAt = ago(18); p.scannedBy = "Aisling Ryan";
    p.exception = "Pallet count on the docket (" + (j.pallets - 1) + ") is one short of the job (" + j.pallets + ").";
    p.read = { recipient: "K. Fahy", signedAt: j.deliveredAt || ago(240), ref: j.ref, pallets: j.pallets - 1, condition: "Signed for " + (j.pallets - 1) + " pallets", conf: "check" };
    j.pod = "exception";
  })();
}

/* ── inbound: the morning's emails and API submissions ───────────────── */

// Corrán's API batch, with CR-77412 in it once only.
const corranBatch = Array.from(new Set(JOBS.filter((j) => j.customerId === "corran" && j.date === day(1) && j.source === "api" && j.id !== corranApi.id).map((j) => j.id).slice(0, 14).concat(corranApi.id)));
const faytheBatch = JOBS.filter((j) => j.customerId === "faythe" && j.date === day(1)).map((j) => j.id).slice(0, 9);

const INBOUND: Inbound[] = [
  {
    id: "IN-1048", kind: "email", scenario: "new-job", customerId: "knockmeal",
    from: "Úna Breathnach", fromEmail: "orders@knockmealfoods.example", to: "transport@cappoquinlogistics.example",
    subject: "Collection tomorrow: 3 pallets Dungarvan to Naas, ref CL-4821", receivedAt: ago(6),
    body: [
      "Hi Siobhán,",
      "Please collect three pallets from Dungarvan for delivery to Naas tomorrow. Reference CL-4821. Each pallet is 1,200 × 1,000 mm and weighs 400 kg.",
      "Our docket is attached as usual, two copies to travel with the load please.",
      "Thanks,\nÚna",
    ],
    attachments: [{ id: "AT-1", name: "Knockmeal_docket_CL-4821.pdf", kind: "docket", pages: 1 }],
    extraction: {
      customerId: "knockmeal", ref: "CL-4821", collection: SITES.knockmeal,
      delivery: { name: "Kerrigan Wholesale", line: "Unit 7, Osberstown Business Park", town: "Naas", county: "Kildare", eircode: "W91 R2C6" },
      region: "Kildare", date: day(1), dateNote: "Email says \"tomorrow\", sent today", window: "08:00 to 12:00",
      pallets: 3, dims: "1,200 × 1,000 mm", heightMm: 1450, perPalletKg: 400, weightKg: 1200,
      instructions: "Tail-lift required. Deliver 08:00 to 12:00.",
      conf: { customer: "high", ref: "high", collection: "high", delivery: "high", date: "inferred", pallets: "high", dims: "high", weight: "high", instructions: "high", docs: "high" },
      sources: { customer: "Sender address and account", ref: "Email body", collection: "Account default, Knockmeal site", delivery: "Docket, consignee block", date: "Email body", pallets: "Email body", dims: "Email body", weight: "Email body: 400 kg per pallet", instructions: "Docket, notes", docs: "Account settings" },
      notes: { date: "\"Tomorrow\" read against the date the email was sent.", weight: "3 pallets × 400 kg. Total worked out, not guessed.", dims: "Height 1,450 mm from the docket." },
    },
    state: "new", read: false,
  },
  {
    id: "IN-1047", kind: "email", scenario: "api-docket", customerId: "corran",
    from: "Rachel Doyle", fromEmail: "logistics@corranretail.example", to: "transport@cappoquinlogistics.example",
    subject: "Docket for order CR-77412 (Swords store)", receivedAt: ago(19),
    body: [
      "Hello,",
      "Delivery docket for CR-77412 attached. The order went through on the API this morning.",
      "Duty manager will sign at bay 2.",
      "Rachel Doyle\nCorrán Retail Group, Inbound logistics",
    ],
    attachments: [{ id: "AT-2", name: "Corran_store_docket_CR-77412.pdf", kind: "docket", pages: 1 }],
    extraction: {
      customerId: "corran", ref: "CR-77412", collection: DEPOT,
      delivery: { name: "Corrán Retail, Swords store", line: "Airside Retail Park", town: "Swords", county: "Dublin", eircode: "K67 X2P4" },
      region: "Dublin North", date: day(1), window: "06:00 to 10:00", pallets: 4, dims: "1,200 × 1,000 mm", heightMm: 1600, weightKg: 1480,
      conf: { customer: "high", ref: "high", delivery: "high", date: "high", pallets: "high", weight: "high", docs: "high" },
      sources: { customer: "Sender address and account", ref: "Subject and docket", delivery: "Docket, store block", date: "Docket", pallets: "Docket", weight: "Docket" },
      notes: {},
    },
    state: "new", read: false, matchJobId: corranApi.id,
  },
  {
    id: "IN-1046", kind: "email", scenario: "missing-weight", customerId: "blackwater",
    from: "Donal Kearney", fromEmail: "yard@blackwateragri.example", to: "transport@cappoquinlogistics.example",
    subject: "6 pallets to Athlone Friday", receivedAt: ago(41),
    body: [
      "Morning,",
      "Can you lift 6 pallets of bagged feed from the yard in Lismore for Athlone on Friday. Same place as last time, Naughton Farm Supplies.",
      "Usual size pallets.",
      "Donal",
    ],
    attachments: [],
    extraction: {
      customerId: "blackwater", ref: "BA-20931", collection: SITES.blackwater,
      delivery: { name: "Naughton Farm Supplies", line: "Monksland Business Park", town: "Athlone", county: "Westmeath" },
      region: "Midlands", date: day(2), dateNote: "\"Friday\" read as the coming Friday", pallets: 6, dims: "1,200 × 1,000 mm", heightMm: null, perPalletKg: null, weightKg: null,
      conf: { customer: "high", ref: "inferred", collection: "high", delivery: "inferred", date: "inferred", pallets: "high", dims: "inferred", weight: "missing", docs: "high" },
      sources: { customer: "Sender address and account", ref: "None given. Pulse will use the next Blackwater number", collection: "Email body", delivery: "\"Same place as last time\": last Athlone job, 14 Nov", date: "Email body", pallets: "Email body", dims: "\"Usual size\": Blackwater's last 20 jobs", weight: "Not in the email", docs: "Account settings" },
      notes: { weight: "Bagged feed varies from 500 kg to 1,000 kg a pallet. Pulse will not guess a transport-critical weight.", delivery: "Matched to the last Athlone delivery. Worth a glance.", date: "Friday is two days out, not tomorrow." },
    },
    state: "new", read: true,
  },
  {
    id: "IN-1045", kind: "email", scenario: "duplicate", customerId: "decies",
    from: "Brendan Hearne", fromEmail: "despatch@deciespack.example", to: "transport@cappoquinlogistics.example",
    subject: "RE: Booking DP-55120 Limerick", receivedAt: ago(58),
    body: [
      "Hi,",
      "Just making sure you have this one. 6 pallets for Moloney Foodservice Limerick tomorrow, DP-55120. Despatch note attached again.",
      "Brendan",
    ],
    attachments: [{ id: "AT-3", name: "Decies_despatch_note_DP-55120.pdf", kind: "docket", pages: 1 }],
    extraction: {
      customerId: "decies", ref: "DP-55120", collection: SITES.decies,
      delivery: { name: "Moloney Foodservice", line: "Unit 12, Racecourse Business Park", town: "Limerick", county: "Limerick" },
      region: "Limerick", date: day(1), pallets: 6, dims: "1,200 × 1,000 mm", heightMm: 1500, weightKg: 1320,
      conf: { customer: "high", ref: "high", delivery: "high", date: "high", pallets: "high", weight: "high", docs: "high" },
      sources: { customer: "Sender address", ref: "Subject", delivery: "Despatch note", date: "Email body", pallets: "Email body", weight: "Despatch note" },
      notes: {},
    },
    state: "new", read: true, matchJobId: deciesBooked.id,
  },
  {
    id: "IN-1044", kind: "api", scenario: "api-batch", customerId: "corran",
    from: "Corrán Retail Group API", subject: corranBatch.length + " store orders for tomorrow", receivedAt: ago(214),
    body: ["Order batch received from Corrán's integration. Jobs were created directly in Eureka.", "Corrán's dockets follow by email. Pulse matches each one to its job when it lands."],
    attachments: [], api: { endpoint: "Eureka order API (existing)", jobIds: corranBatch },
    state: "done", read: true,
  },
  {
    id: "IN-1043", kind: "api", scenario: "api-batch", customerId: "faythe",
    from: "Faythe Home & Garden API", subject: faytheBatch.length + " orders for tomorrow", receivedAt: ago(262),
    body: ["Order batch received from Faythe's integration. Jobs were created directly in Eureka.", "Faythe uses electronic POD, so no dockets are expected."],
    attachments: [], api: { endpoint: "Eureka order API (existing)", jobIds: faytheBatch },
    state: "done", read: true,
  },
];

/* Emails already booked this morning, so the inbox reads like a real morning. */
{
  const booked = JOBS.filter((j) => j.date === day(1) && j.source === "email" && !j.rich).slice(0, 7);
  booked.forEach((j, i) => {
    const c = C(j.customerId);
    INBOUND.push({
      id: "IN-" + (1042 - i), kind: "email", scenario: "booked", customerId: j.customerId,
      from: c.contact.name, fromEmail: c.contact.email, to: "transport@cappoquinlogistics.example",
      subject: j.pallets + " pallet" + (j.pallets === 1 ? "" : "s") + " to " + j.delivery.town + ", ref " + j.ref,
      receivedAt: ago(80 + i * 23),
      body: ["Hi,", "Please book " + j.pallets + " pallet" + (j.pallets === 1 ? "" : "s") + " for " + j.delivery.name + ", " + j.delivery.town + " tomorrow. Ref " + j.ref + ".", "Thanks,\n" + c.contact.name.split(" ")[0]],
      attachments: c.docket.required ? [{ id: "AT-B" + i, name: c.docket.template.replace(/ /g, "_") + "_" + j.ref + ".pdf", kind: "docket", pages: 1 }] : [],
      state: "booked", jobId: j.id, read: true,
    });
    j.inboundId = "IN-" + (1042 - i);
    j.history.push({ at: ago(80 + i * 23 - 4), text: "Booked from email by the Job Intake Agent, approved by " + pick(["Siobhán Power", "Aisling Ryan"]), sys: "pulse" });
  });
}

/* ── pricing history: approved comparable jobs (fictional) ───────────── */

const EXAMPLES: PriceExample[] = [
  { id: "EX-1", jobId: "PJ-256212", customerId: "helvick", region: "Kildare", town: "Naas", pallets: 2, weightKg: 880, extras: "1 × crated outboard engine", amount: 145, date: day(-23) },
  { id: "EX-2", jobId: "PJ-254870", customerId: "helvick", region: "Dublin South", town: "Citywest", pallets: 2, weightKg: 910, extras: "1 × crated outboard engine", amount: 155, date: day(-41) },
  { id: "EX-3", jobId: "PJ-253391", customerId: "tallow", region: "Kildare", town: "Newbridge", pallets: 2, weightKg: 760, extras: "6 × 4.8 m fence posts", amount: 138, date: day(-58) },
  { id: "EX-4", jobId: "PJ-251720", customerId: "helvick", region: "Kildare", town: "Kildare", pallets: 3, weightKg: 1180, extras: "1 × boxed water tank", amount: 150, date: day(-77) },
  { id: "EX-5", jobId: "PJ-250064", customerId: "blackwater", region: "Midlands", town: "Portlaoise", pallets: 2, weightKg: 1040, extras: "2 × loose drums", amount: 140, date: day(-96) },
];
// Generated history adds plain irregular loads; loads with odd pieces come from the hand-written set above.
for (const j of JOBS.filter((x) => x.price && x.irregular && !x.extras).slice(0, 40)) {
  EXAMPLES.push({ id: "EX-" + (EXAMPLES.length + 1), jobId: j.id, customerId: j.customerId, region: j.region, town: j.delivery.town,
    pallets: j.pallets, weightKg: j.weightKg || 0, extras: j.extras, amount: j.price!.amount, date: j.date });
}

/* ── warehouse (Navitas; Suirvale on Total Recall) ───────────────────── */

export const ZONES: Record<Zone, { capacity: number; label: string; aisles: string[] }> = {
  Ambient: { capacity: 1520, label: "Ambient racking", aisles: ["A", "B", "C", "D", "E", "F", "G", "H"] },
  Chilled: { capacity: 260, label: "Chilled store, 2 to 5 °C", aisles: ["C1", "C2", "C3"] },
  Floor: { capacity: 220, label: "Block stack floor", aisles: ["F1", "F2"] },
};

const PRODUCTS: { cid: string; sku: string; desc: string; zone: Zone; unit: Stock["unit"]; per: [number, number]; batch: boolean; shelfDays?: [number, number]; system: Stock["system"]; weight: number }[] = [
  { cid: "knockmeal", sku: "KF-OAT-1K", desc: "Porridge oats 1 kg, case of 12", zone: "Ambient", unit: "cases", per: [60, 80], batch: true, shelfDays: [120, 300], system: "navitas", weight: 40 },
  { cid: "knockmeal", sku: "KF-GRN-500", desc: "Granola 500 g, case of 8", zone: "Ambient", unit: "cases", per: [90, 120], batch: true, shelfDays: [90, 240], system: "navitas", weight: 15 },
  { cid: "copper", sku: "CC-GIN-70", desc: "Copper Coast gin 70 cl, case of 6", zone: "Ambient", unit: "cases", per: [80, 100], batch: true, shelfDays: [400, 900], system: "navitas", weight: 33 },
  { cid: "copper", sku: "CC-TON-24", desc: "Tonic 200 ml, case of 24", zone: "Ambient", unit: "cases", per: [70, 90], batch: true, shelfDays: [8, 200], system: "navitas", weight: 50 },
  { cid: "ardfinnan", sku: "AD-BUT-250", desc: "Butter 250 g, case of 40", zone: "Chilled", unit: "cases", per: [70, 90], batch: true, shelfDays: [20, 60], system: "navitas", weight: 10 },
  { cid: "ardfinnan", sku: "AD-CHD-5K", desc: "Cheddar 5 kg block, case of 2", zone: "Chilled", unit: "cases", per: [60, 75], batch: true, shelfDays: [60, 160], system: "navitas", weight: 10 },
  { cid: "faythe", sku: "FH-CMP-50", desc: "Peat-free compost 50 L", zone: "Floor", unit: "bags", per: [36, 40], batch: false, system: "navitas", weight: 20 },
  { cid: "faythe", sku: "FH-FRN-SET", desc: "Garden bench, flat-packed", zone: "Ambient", unit: "cartons", per: [16, 24], batch: false, system: "navitas", weight: 30 },
  { cid: "faythe", sku: "FH-POT-30", desc: "Glazed planter 30 cm", zone: "Ambient", unit: "units", per: [40, 60], batch: false, system: "navitas", weight: 12 },
  { cid: "corran", sku: "CR-XD-MIX", desc: "Cross-dock store mix", zone: "Ambient", unit: "cartons", per: [30, 48], batch: false, system: "navitas", weight: 18 },
  { cid: "decies", sku: "DP-FLM-RL", desc: "Stretch film rolls", zone: "Floor", unit: "rolls", per: [24, 36], batch: false, system: "navitas", weight: 16 },
  { cid: "suirvale", sku: "SV-GLV-NT", desc: "Nitrile gloves, carton of 10 boxes", zone: "Ambient", unit: "cartons", per: [40, 60], batch: true, shelfDays: [300, 900], system: "totalrecall", weight: 7 },
  { cid: "suirvale", sku: "SV-DRS-ST", desc: "Sterile dressings, carton", zone: "Ambient", unit: "cartons", per: [30, 50], batch: true, shelfDays: [180, 700], system: "totalrecall", weight: 6 },
];

const STOCK: Stock[] = [];
{
  let pid = 48100;
  const zoneCount: Record<Zone, number> = { Ambient: 0, Chilled: 0, Floor: 0 };
  const targets: Record<Zone, number> = { Ambient: 1214, Chilled: 231, Floor: 161 };
  const byZone = (z: Zone) => PRODUCTS.filter((p) => p.zone === z);
  for (const z of ["Ambient", "Chilled", "Floor"] as Zone[]) {
    const prods = byZone(z);
    for (let i = 0; i < targets[z]; i++) {
      const p = prods[i % prods.length];
      const aisle = pick(ZONES[z].aisles);
      const received = -int(2, 160);
      // Stock in the warehouse is in date: anything the shelf life would put in the past is read as
      // a later batch, at least three weeks out. WX-303's tonic is set to 11 days below.
      const shelf = p.shelfDays ? received + int(p.shelfDays[0], p.shelfDays[1]) : 0;
      const expiry = p.shelfDays ? day(shelf >= 21 ? shelf : 21 + (((shelf % 90) + 90) % 90)) : undefined;
      STOCK.push({
        palletId: (p.system === "navitas" ? "NV-" : "TR-") + pid++, sku: p.sku, desc: p.desc, customerId: p.cid,
        location: z === "Floor" ? aisle + "-" + String(int(1, 40)).padStart(2, "0") : aisle + "-" + String(int(1, 28)).padStart(2, "0") + "-" + int(1, 5),
        zone: z, qty: int(p.per[0], p.per[1]), unit: p.unit, batch: p.batch ? "L" + int(2410, 2649) + pick(["A", "B", "C"]) : undefined,
        expiry, receivedOn: day(received), system: p.system, state: "stored",
      });
      zoneCount[z]++;
    }
  }
}

const ORDERS: WhOrder[] = [];
const MOVES: Movement[] = [];
{
  let mv = 90410;
  const move = (m: Omit<Movement, "id">) => MOVES.push({ id: "MV-" + mv++, ...m });
  // Goods in today.
  const inbound: [string, string, number, WhOrder["status"], string, string][] = [
    ["knockmeal", "KF-PO-8812", 12, "received", "07:10", "Own fleet, R21"],
    ["copper", "CC-ASN-3390", 18, "received", "07:45", "Dee Freight"],
    ["faythe", "FH-ASN-1207", 22, "receiving", "09:30", "Rosslare container"],
    ["ardfinnan", "AD-ASN-5521", 10, "arrived", "10:15", "Own fleet, chilled"],
    ["corran", "CR-XD-0412", 16, "scheduled", "13:00", "Corrán supplier"],
    ["suirvale", "SV-GRN-2290", 8, "scheduled", "14:30", "Suirvale import"],
    ["decies", "DP-ASN-7701", 9, "scheduled", "15:15", "Own fleet, R22"],
  ];
  inbound.forEach(([cid, ref, pallets, status, time, carrier], i) => {
    const sys = cid === "suirvale" ? "totalrecall" : "navitas";
    const p = PRODUCTS.find((x) => x.cid === cid)!;
    const ids: string[] = [];
    const received = status === "received" ? pallets : status === "receiving" ? Math.round(pallets * 0.6) : 0;
    for (let k = 0; k < received; k++) {
      const pal = STOCK.find((s) => s.customerId === cid && s.zone === p.zone && s.receivedOn !== day(0) && !ids.includes(s.palletId));
      if (!pal) break;
      pal.receivedOn = day(0);
      ids.push(pal.palletId);
      move({ at: at(0, time), type: "receipt", palletId: pal.palletId, to: "Goods in bay " + ((i % 3) + 1), qty: pal.qty, ref, by: pick(["Ger Cummins", "Paul Hennessy"]), system: sys });
      if (status === "received") move({ at: at(0, time.replace(/:(\d\d)/, (_, m) => ":" + String(Math.min(59, Number(m) + 25)).padStart(2, "0"))), type: "putaway", palletId: pal.palletId, from: "Goods in bay " + ((i % 3) + 1), to: pal.location, qty: pal.qty, ref, by: "Ger Cummins", system: sys });
    }
    ORDERS.push({ id: "GI-" + (5310 + i), kind: "in", customerId: cid, ref, due: at(0, time), pallets, lines: int(2, 9), picked: received, packed: received,
      status, carrier, system: sys, palletIds: ids });
  });
  // Goods out: orders being picked for tomorrow's transport and collections.
  const outbound: [string, string, number, WhOrder["status"], string][] = [
    ["faythe", "FH-SO-44120", 6, "picking", "15:00"], ["faythe", "FH-SO-44121", 3, "picking", "15:00"],
    ["faythe", "FH-SO-44125", 4, "packed", "15:00"], ["knockmeal", "KF-SO-19044", 8, "loaded", "11:00"],
    ["knockmeal", "KF-SO-19047", 5, "picking", "16:00"], ["copper", "CC-SO-2281", 10, "packed", "14:00"],
    ["copper", "CC-SO-2284", 6, "scheduled", "17:00"], ["ardfinnan", "AD-SO-9902", 7, "picking", "16:30"],
    ["corran", "CR-XD-0409", 12, "dispatched", "08:30"], ["corran", "CR-XD-0410", 9, "loaded", "12:30"],
    ["suirvale", "SV-SO-6610", 4, "picking", "15:30"], ["suirvale", "SV-SO-6614", 2, "scheduled", "17:30"],
    ["decies", "DP-SO-3317", 6, "packed", "15:45"], ["knockmeal", "KF-SO-19049", 3, "scheduled", "17:00"],
  ];
  outbound.forEach(([cid, ref, pallets, status, time], i) => {
    const sys = cid === "suirvale" ? "totalrecall" : "navitas";
    const lines = int(3, 14);
    const done = status === "scheduled" ? 0 : status === "picking" ? Math.max(1, Math.floor(lines * (0.3 + R() * 0.5))) : lines;
    const ids: string[] = [];
    const pals = STOCK.filter((s) => s.customerId === cid && s.state === "stored" && s.receivedOn !== day(0)).slice(i * 2, i * 2 + pallets);
    for (const pal of pals) {
      pal.state = status === "dispatched" ? "picked" : status === "scheduled" ? "allocated" : status === "picking" ? "allocated" : "picked";
      ids.push(pal.palletId);
      if (status !== "scheduled") move({ at: at(0, ["08:05", "09:20", "10:40", "11:55", "12:30", "13:45"][i % 6]), type: "pick", palletId: pal.palletId, from: pal.location, to: "Marshalling lane " + ((i % 4) + 1), qty: pal.qty, ref, by: pick(["Mark Tobin", "Ger Cummins", "Liz Barron"]), system: sys });
      if (status === "dispatched") move({ at: at(0, time), type: "dispatch", palletId: pal.palletId, from: "Marshalling lane " + ((i % 4) + 1), to: "Vehicle", qty: pal.qty, ref, by: "Ger Cummins", system: sys });
    }
    const job = JOBS.find((j) => j.customerId === cid && j.date === day(1) && j.collection.name === DEPOT.name && !j.rich && !ORDERS.some((o) => o.jobId === j.id));
    ORDERS.push({ id: "GO-" + (7720 + i), kind: "out", customerId: cid, ref, due: at(0, time), pallets: pals.length, lines, picked: done, packed: status === "packed" || status === "loaded" || status === "dispatched" ? lines : 0,
      status, carrier: "Cappoquin transport", system: sys, jobId: status === "dispatched" ? undefined : job?.id, palletIds: ids });
  });
  // Dispatched pallets have left: they no longer occupy a location.
  const gone = new Set(ORDERS.filter((o) => o.status === "dispatched").flatMap((o) => o.palletIds));
  for (let i = STOCK.length - 1; i >= 0; i--) if (gone.has(STOCK[i].palletId)) STOCK.splice(i, 1);
  // Older movement history, so a pallet's story goes back further than today.
  for (const s of STOCK.slice(0, 400)) {
    if (s.receivedOn === day(0)) continue;
    const d = dayDiff(s.receivedOn);
    move({ at: at(d, "08:30"), type: "receipt", palletId: s.palletId, to: "Goods in bay 1", qty: s.qty, ref: "ASN-" + (s.receivedOn.replace(/-/g, "").slice(2)), by: "Ger Cummins", system: s.system });
    move({ at: at(d, "09:05"), type: "putaway", palletId: s.palletId, from: "Goods in bay 1", to: s.location, qty: s.qty, ref: "ASN-" + (s.receivedOn.replace(/-/g, "").slice(2)), by: "Ger Cummins", system: s.system });
  }
  MOVES.sort((a, b) => b.at.localeCompare(a.at));
}

const WH_EX: WhException[] = [];
{
  const chilled = STOCK.filter((s) => s.zone === "Chilled" && s.location.startsWith("C2"));
  WH_EX.push({
    id: "WX-301", kind: "temperature", title: "Chilled bay C2 ran warm overnight", system: "navitas", severity: "high", raisedAt: ago(96),
    detail: "Probe C2-3 read above 5 °C for 42 minutes between 03:10 and 03:52. " + chilled.length + " Ardfinnan pallets are in C2. Readings are illustrative fixture data.",
    readings: [3.4, 3.6, 3.5, 3.9, 4.6, 5.4, 5.9, 6.1, 5.7, 5.1, 4.4, 3.9, 3.6, 3.5], state: "open", palletId: chilled[0]?.palletId,
  });
  const short = ORDERS.find((o) => o.ref === "FH-ASN-1207")!;
  WH_EX.push({ id: "WX-302", kind: "short", title: "Faythe container 2 pallets short", system: "navitas", severity: "medium", raisedAt: ago(48),
    detail: "ASN FH-ASN-1207 lists 22 pallets. Receiving has counted 20 on the container so far.", orderId: short.id, state: "open" });
  const exp = STOCK.filter((s) => s.sku === "CC-TON-24" && s.expiry).sort((a, b) => (a.expiry || "").localeCompare(b.expiry || ""))[0];
  if (exp) {
    exp.expiry = day(11);
    WH_EX.push({ id: "WX-303", kind: "expiry", title: "Tonic batch " + exp.batch + " expires in 11 days", system: "navitas", severity: "medium", raisedAt: ago(300),
      detail: "Pallet " + exp.palletId + " at " + exp.location + ". Copper Coast asked to be told at 14 days.", palletId: exp.palletId, state: "open" });
  }
  const dmg = STOCK.find((s) => s.customerId === "faythe" && s.sku === "FH-FRN-SET")!;
  dmg.state = "hold";
  WH_EX.push({ id: "WX-304", kind: "damage", title: "Damaged pallet on hold", system: "navitas", severity: "low", raisedAt: ago(170),
    detail: "Forklift contact at " + dmg.location + ". Two cartons crushed. Pallet " + dmg.palletId + " is on hold until Faythe decides.", palletId: dmg.palletId, state: "assigned", assignee: "Ger Cummins" });
  const loc = STOCK.find((s) => s.customerId === "suirvale")!;
  WH_EX.push({ id: "WX-305", kind: "location", title: "Pallet scanned in the wrong bay", system: "totalrecall", severity: "low", raisedAt: ago(75),
    detail: "Total Recall has " + loc.palletId + " at " + loc.location + "; the picker scanned it two bays along. Needs a recount.", palletId: loc.palletId, state: "open" });
}

/* ── document storage (Total Recall) ─────────────────────────────────── */

const BOXES: Box[] = [];
const REQUESTS: StoreRequest[] = [];
{
  const depts: Record<string, string[]> = {
    keanedalton: ["Conveyancing", "Probate", "Litigation", "Commercial"],
    suirside: ["Tax returns", "Payroll", "Audit files"],
    coppercoasthousing: ["Tenancy files", "Maintenance", "Board papers"],
    deise: ["Finance", "HR archive", "Quality records"],
    knockmeal: ["Finance", "HR archive"],
  };
  const custody = (recv: string, loc: string): Custody[] => [
    { at: recv + "T09:40:00.000Z", event: "Collected from customer, sealed", by: pick(["Niall Coffey", "Orla Mulcahy"]), where: "Customer premises" },
    { at: recv + "T13:15:00.000Z", event: "Received and barcoded", by: "Orla Mulcahy", where: "Records intake" },
    { at: recv + "T13:40:00.000Z", event: "Put away to " + loc, by: "Niall Coffey", where: "Document store" },
  ];
  let n = 10440;
  for (const [cid, list] of Object.entries(depts)) {
    const count = cid === "keanedalton" ? 24 : 12;
    for (let i = 0; i < count; i++) {
      // BX-10482 is Keane Dalton's hero box; the generator steps over it.
      if (n === 10482) n++;
      const id = "BX-" + n++;
      const year = 2009 + int(0, 14);
      const dept = pick(list);
      const location = { store: "Store " + int(1, 3), aisle: "Aisle " + "ABCDEFGHJK"[int(0, 9)], bay: "Bay " + int(1, 24), level: "Level " + int(1, 5) };
      const loc = location.store + " · " + location.aisle + " · " + location.bay + " · " + location.level;
      const recv = day(-int(200, 3600));
      BOXES.push({ id, barcode: "CL" + String(n * 7).padStart(8, "0"), customerId: cid, desc: dept + " files " + year, dept, location,
        status: "stored", receivedOn: recv, retention: "Review " + (year + 7 + int(0, 4)), custody: custody(recv, loc) });
    }
  }
  // Hero E: the legal client's urgent retrieval.
  const hero = BOXES.find((b) => b.customerId === "keanedalton")!;
  const idx = BOXES.indexOf(hero);
  const fixed: Box = {
    ...hero, id: "BX-10482", barcode: "CL00073374", desc: "Commercial matter files 2016, ref range KD-16-0400 to KD-16-0460", dept: "Commercial",
    location: { store: "Store 2", aisle: "Aisle K", bay: "Bay 14", level: "Level 3" }, status: "requested", receivedOn: "2019-03-14",
    retention: "Review 2027",
    custody: [
      { at: "2019-03-14T09:40:00.000Z", event: "Collected from Keane Dalton, sealed, 1 of 18", by: "Niall Coffey", where: "Keane Dalton, The Mall, Waterford" },
      { at: "2019-03-14T13:15:00.000Z", event: "Received and barcoded", by: "Orla Mulcahy", where: "Records intake" },
      { at: "2019-03-14T13:42:00.000Z", event: "Put away to Store 2 · Aisle K · Bay 14 · Level 3", by: "Niall Coffey", where: "Document store" },
      { at: "2023-06-02T10:05:00.000Z", event: "Retrieved for customer, delivered by van", by: "Niall Coffey", where: "Keane Dalton" },
      { at: "2023-06-09T11:20:00.000Z", event: "Returned, seal checked, put back to Bay 14", by: "Orla Mulcahy", where: "Document store" },
      { at: ago(68), event: "Retrieval requested through the Total Recall portal by Sinéad Walsh", by: "Keane Dalton", where: "Total Recall portal" },
    ],
  };
  BOXES.splice(idx, 1, fixed);
  BOXES.sort((a, b) => a.id.localeCompare(b.id));

  const pickBoxes = (cid: string, k: number) => BOXES.filter((b) => b.customerId === cid && b.status === "stored").slice(0, k);
  REQUESTS.push({ id: "RQ-2291", kind: "retrieval", customerId: "keanedalton", boxIds: ["BX-10482"], boxes: 1, requestedAt: ago(68), dueBy: ago(-150),
    via: "Total Recall portal", by: "Sinéad Walsh", urgency: "urgent", state: "open", note: "Needed for a client meeting this afternoon." });
  const s3 = pickBoxes("suirside", 3);
  s3.forEach((b) => { b.status = "retrieved"; b.custody.push({ at: ago(95), event: "Retrieved from " + b.location.bay + ", staged for the van", by: "Niall Coffey", where: "Records dispatch" }); });
  REQUESTS.push({ id: "RQ-2290", kind: "retrieval", customerId: "suirside", boxIds: s3.map((b) => b.id), boxes: 3, requestedAt: ago(1220), dueBy: at(0, "12:00"),
    via: "Email", by: "Ronan Butler", urgency: "standard", state: "in-progress", assignee: "Niall Coffey", run: "R21 Local" });
  const d2 = pickBoxes("deise", 2);
  d2.forEach((b) => { b.status = "dispatched"; b.custody.push({ at: ago(140), event: "Dispatched on van, R21 Local", by: "Niall Coffey", where: "Records dispatch" }); });
  REQUESTS.push({ id: "RQ-2288", kind: "retrieval", customerId: "deise", boxIds: d2.map((b) => b.id), boxes: 2, requestedAt: ago(1500), dueBy: at(0, "11:00"),
    via: "Total Recall portal", by: "Alan Cleary", urgency: "standard", state: "in-progress", assignee: "Niall Coffey", run: "R21 Local" });
  const c4 = pickBoxes("coppercoasthousing", 4);
  c4.forEach((b) => { b.status = "returned"; b.custody.push({ at: ago(200), event: "Returned by customer, seal checked, put back", by: "Orla Mulcahy", where: "Document store" }); });
  REQUESTS.push({ id: "RQ-2286", kind: "return", customerId: "coppercoasthousing", boxIds: c4.map((b) => b.id), boxes: 4, requestedAt: ago(2900), dueBy: at(0, "10:00"),
    via: "Phone", by: "Majella Power", urgency: "standard", state: "done", assignee: "Orla Mulcahy" });
  REQUESTS.push({ id: "RQ-2292", kind: "collection", customerId: "coppercoasthousing", boxIds: [], boxes: 24, requestedAt: ago(40), dueBy: at(1, "14:00"),
    via: "Email", by: "Majella Power", urgency: "standard", state: "open", note: "24 new archive boxes of closed tenancy files." });
  REQUESTS.push({ id: "RQ-2289", kind: "intake", customerId: "deise", boxIds: [], boxes: 36, requestedAt: ago(1400), dueBy: at(0, "12:00"),
    via: "Email", by: "Alan Cleary", urgency: "standard", state: "done", assignee: "Orla Mulcahy", note: "36 boxes collected this morning, barcoded and put away." });
  REQUESTS.push({ id: "RQ-2293", kind: "retrieval", customerId: "knockmeal", boxIds: pickBoxes("knockmeal", 1).map((b) => b.id), boxes: 1, requestedAt: ago(25), dueBy: at(1, "12:00"),
    via: "Total Recall portal", by: "Úna Breathnach", urgency: "standard", state: "open" });
  for (const b of BOXES.filter((x) => REQUESTS.find((r) => r.id === "RQ-2293")!.boxIds.includes(x.id))) {
    b.status = "requested";
    b.custody.push({ at: ago(25), event: "Retrieval requested through the Total Recall portal", by: "Knockmeal Foods", where: "Total Recall portal" });
  }
}

/* ── activity log ───────────────────────────────────────────────────── */

let EV = 1;
const ev = (min: number, e: Omit<OpsEvent, "id" | "at">): OpsEvent => ({ id: "EV-" + EV++, at: ago(min), ...e });
const ACTIVITY: OpsEvent[] = [
  ev(6, { sys: "email", actor: "Job Intake Agent", kind: "agent", text: "New email from Knockmeal Foods: 3 pallets Dungarvan to Naas, CL-4821", division: "transport", ref: { page: "Transport", id: "IN-1048", label: "IN-1048" } }),
  ev(18, { sys: "totalrecall", actor: "Total Recall", kind: "system", text: "Portal request RQ-2293 from Knockmeal Foods: 1 box retrieval", division: "storage", ref: { page: "Storage", id: "RQ-2293", label: "RQ-2293" } }),
  ev(19, { sys: "email", actor: "Docket Agent", kind: "agent", text: "Corrán docket for CR-77412 arrived by email. It matches a job Corrán's API created this morning", division: "transport", ref: { page: "Transport", id: "IN-1047", label: "IN-1047" } }),
  ev(35, { sys: "pulse", actor: "POD Agent", kind: "agent", text: "3 signed dockets scanned. Read and matched, waiting for a check", division: "transport", ref: { page: "POD", id: "received", label: "Received" } }),
  ev(41, { sys: "email", actor: "Job Intake Agent", kind: "agent", text: "Blackwater Agri: 6 pallets to Athlone, no weight given. Held, not guessed", division: "transport", ref: { page: "Transport", id: "IN-1046", label: "IN-1046" } }),
  ev(48, { sys: "navitas", actor: "Navitas", kind: "system", text: "Receiving FH-ASN-1207: 20 of 22 pallets counted", division: "warehouse", ref: { page: "Warehousing", id: "WX-302", label: "WX-302" } }),
  ev(58, { sys: "email", actor: "Job Intake Agent", kind: "agent", text: "Decies resent DP-55120. Already booked yesterday through the portal: no second job", division: "transport", ref: { page: "Transport", id: "IN-1045", label: "IN-1045" } }),
  ev(68, { sys: "totalrecall", actor: "Total Recall", kind: "system", text: "Urgent retrieval RQ-2291 from Keane Dalton: box BX-10482 by " + fmtTime(ago(-150)), division: "storage", ref: { page: "Storage", id: "RQ-2291", label: "RQ-2291" } }),
  ev(96, { sys: "navitas", actor: "Navitas", kind: "system", text: "Temperature alert: chilled bay C2 above 5 °C for 42 minutes overnight", division: "warehouse", ref: { page: "Warehousing", id: "WX-301", label: "WX-301" } }),
  ev(120, { sys: "pulse", actor: "Docket Agent", kind: "agent", text: "CR-77412 is planned for tomorrow without Corrán's docket", division: "transport", ref: { page: "Dispatch", id: corranApi.id, label: "CR-77412" } }),
  ev(150, { sys: "pulse", actor: "Pricing Agent", kind: "agent", text: "Helvick HM-2207 delivered: irregular load, comparables ready for Thomas", division: "transport", ref: { page: "Pricing", id: helvickB.id, label: "HM-2207" } }),
  ev(214, { sys: "api", actor: "Corrán API", kind: "system", text: "Corrán sent " + corranBatch.length + " store orders for tomorrow straight into Eureka", division: "transport", ref: { page: "Transport", id: "IN-1044", label: "IN-1044" } }),
  ev(262, { sys: "api", actor: "Faythe API", kind: "system", text: "Faythe sent " + faytheBatch.length + " orders for tomorrow straight into Eureka", division: "transport", ref: { page: "Transport", id: "IN-1043", label: "IN-1043" } }),
  ev(300, { sys: "navitas", actor: "Navitas", kind: "system", text: "Copper Coast tonic batch due to expire in 11 days", division: "warehouse", ref: { page: "Warehousing", id: "WX-303", label: "WX-303" } }),
  ev(330, { sys: "pulse", actor: "Operations Briefing Agent", kind: "agent", text: "Morning brief compiled across transport, warehouse and document storage", division: "transport" }),
  ev(410, { sys: "eureka", actor: "Eureka", kind: "system", text: "24 runs released for today", division: "transport", ref: { page: "Dispatch", id: "today", label: "Today's runs" } }),
];

/* ── assemble ───────────────────────────────────────────────────────── */

export function seed(): OpsState {
  const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
  return {
    customers: clone(CUSTOMERS),
    inbound: clone(INBOUND),
    drafts: [],
    jobs: clone(JOBS),
    vehicles: clone(VEHICLES),
    drivers: clone(DRIVERS),
    routes: clone(ROUTES),
    pods: clone(PODS),
    examples: clone(EXAMPLES),
    stock: clone(STOCK),
    orders: clone(ORDERS),
    movements: clone(MOVES),
    whExceptions: clone(WH_EX),
    boxes: clone(BOXES),
    requests: clone(REQUESTS),
    activity: clone(ACTIVITY),
    sageBatches: [],
    staff: clone(STAFF),
    view: "management",
    ui: {
      transportTab: "intake", inboundId: "IN-1048", jobId: null, dispatchRoute: null, pricingTab: "queue", pricingJob: null,
      podTab: "awaiting", podQuery: "", podId: null, whTab: "overview", whFocus: null, storageTab: "requests", boxId: null,
      requestId: null, customerId: null, financeTab: "readiness",
    },
    seq: 1,
  };
}

/** Story anchors other modules refer to by name. */
export const HERO = {
  emailA: "IN-1048",
  emailC: "IN-1047",
  emailMissing: "IN-1046",
  emailDuplicate: "IN-1045",
  apiJobC: corranApi.id,
  pricingB: helvickB.id,
  podD: histD.id,
  box: "BX-10482",
  retrieval: "RQ-2291",
  routeA: r07,
  tempException: "WX-301",
};
