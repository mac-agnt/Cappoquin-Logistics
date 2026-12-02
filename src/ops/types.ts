/* The one data model behind every Cappoquin page. Customers, inbound emails and API batches,
   transport jobs, routes, vehicles, drivers, dockets, PODs, pricing examples, warehouse stock and
   movements, storage boxes and requests, and the activity log all live in one store
   (store.ts) and every total on screen is derived from it (derive.ts). Nothing here is live:
   Eureka, Navitas, Total Recall, Sage, email and the print queue are simulated. */

export type Division = "transport" | "warehouse" | "storage";

/** Systems Cappoquin already runs, plus Pulse itself. */
export type SystemId = "eureka" | "email" | "navitas" | "totalrecall" | "sage" | "print" | "api" | "portal" | "pulse" | "tracking";

export type Region =
  | "Local"
  | "South East"
  | "Cork"
  | "Kerry"
  | "Limerick"
  | "Galway"
  | "Midlands"
  | "Kildare"
  | "Dublin North"
  | "Dublin South"
  | "North West";

export interface Place {
  name: string;
  line: string;
  town: string;
  county: string;
  eircode?: string;
}

export interface RateCard {
  /** € per pallet by distance band. */
  local: number;
  near: number;
  mid: number;
  far: number;
  /** Minimum charge per job. */
  min: number;
}

export interface Customer {
  id: string;
  name: string;
  short: string;
  sector: string;
  town: string;
  accountRef: string; // Sage account
  since: number;
  contact: { name: string; role: string; email: string; phone: string };
  /** How transport jobs arrive today. */
  channel: "email" | "api" | "email+portal";
  api: "live" | "none";
  /** Customer-specific paperwork rules (account-level configuration). */
  docket: { required: boolean; template: string; copies: number; returnPod: boolean; note: string };
  /** Pricing: an agreed rate card, a regular template, or priced job by job. */
  pricing: { kind: "rate" | "template" | "quote"; card?: RateCard; note: string };
  divisions: Division[];
  /** Total Recall holdings for storage customers (boxes held). */
  boxesHeld?: number;
  /** Portal the customer already uses. */
  portal?: string;
}

export type JobStatus = "review" | "booked" | "planned" | "out" | "delivered";
export type PrintState = "none" | "prepared" | "requested" | "printed";
export type PodState = "na" | "awaiting" | "received" | "attached" | "exception";
export type PriceMethod = "rate" | "template" | "suggested" | "voice" | "typed" | "batch";

export interface JobDocs {
  /** Customer requires its own physical docket with this job. */
  required: boolean;
  copies: number;
  /** Original customer docket received (email attachment or API). */
  original: boolean;
  customerCopy: boolean;
  returnCopy: boolean;
  print: PrintState;
  /** Name of the received document, when there is one. */
  file?: string;
}

export interface JobEvent {
  at: string;
  text: string;
  sys: SystemId;
  by?: string;
}

export interface Job {
  id: string; // Pulse record, PJ-xxxxx
  eurekaId?: string; // Eureka job number once submitted (simulated)
  customerId: string;
  ref: string; // customer reference
  source: "email" | "api" | "portal";
  receivedAt: string;
  collection: Place;
  delivery: Place;
  region: Region;
  /** Requested delivery date, yyyy-mm-dd. */
  date: string;
  window?: string;
  pallets: number;
  dims?: string; // "1,200 × 1,000 mm"
  heightMm?: number | null;
  weightKg: number | null;
  extras?: string; // additional pieces
  extraKg?: number;
  instructions?: string;
  docs: JobDocs;
  routeId?: string;
  stop?: number;
  status: JobStatus;
  deliveredAt?: string;
  recipient?: string;
  pod: PodState;
  podId?: string;
  /** Irregular consignment: Thomas prices it by hand. */
  irregular: boolean;
  price?: { amount: number; method: PriceMethod; by: string; at: string; note?: string };
  invoiced?: { at: string; batch: string };
  exceptions: string[];
  /** Hand-written records the demo tells stories with. */
  rich?: boolean;
  inboundId?: string;
  history: JobEvent[];
}

/* ── intake ─────────────────────────────────────────────────────────── */

export interface Attachment {
  id: string;
  name: string;
  kind: "docket" | "pdf" | "csv" | "image";
  pages: number;
}

export type FieldKey =
  | "customer"
  | "ref"
  | "collection"
  | "delivery"
  | "date"
  | "pallets"
  | "dims"
  | "weight"
  | "extras"
  | "instructions"
  | "docs";

export type Confidence = "high" | "inferred" | "missing" | "edited";

export interface Field {
  key: FieldKey;
  label: string;
  value: string;
  conf: Confidence;
  /** Where the value was read from: "Email body", "Docket p1", "Account settings". */
  source: string;
  note?: string;
  /** Transport-critical: the job cannot be approved while this is missing. */
  critical?: boolean;
}

export interface Extraction {
  customerId: string;
  ref: string;
  collection: Place;
  delivery: Place;
  region: Region;
  date: string;
  dateNote?: string;
  window?: string;
  pallets: number;
  dims?: string;
  heightMm?: number | null;
  /** Per-pallet weight as stated, when it was stated per pallet. */
  perPalletKg?: number | null;
  weightKg: number | null;
  extras?: string;
  instructions?: string;
  /** Which fields came from where, and which need a look. */
  conf: Partial<Record<FieldKey, Confidence>>;
  sources: Partial<Record<FieldKey, string>>;
  notes: Partial<Record<FieldKey, string>>;
}

export type InboundScenario = "new-job" | "missing-weight" | "api-docket" | "duplicate" | "api-batch" | "booked";

export type InboundState = "new" | "draft" | "matched" | "booked" | "exception" | "duplicate" | "done";

export interface Inbound {
  id: string;
  kind: "email" | "api";
  scenario: InboundScenario;
  customerId: string;
  from: string;
  fromEmail?: string;
  to?: string;
  subject: string;
  receivedAt: string;
  body: string[];
  attachments: Attachment[];
  /** API batches already created their jobs in Eureka. */
  api?: { endpoint: string; jobIds: string[] };
  extraction?: Extraction;
  state: InboundState;
  draftId?: string;
  jobId?: string;
  /** Existing job this matches (API docket) or duplicates. */
  matchJobId?: string;
  /** Pulse asked the customer for something (simulated, not sent). */
  asked?: { at: string; what: string };
  read: boolean;
}

export interface DraftIssue {
  key: FieldKey | "duplicate";
  text: string;
  blocking: boolean;
}

export interface Draft {
  id: string;
  inboundId: string;
  customerId: string;
  createdAt: string;
  fields: Field[];
  issues: DraftIssue[];
  status: "review" | "approved" | "rejected";
  jobId?: string;
  /** Totals worked out from the fields, never guessed. */
  totalKg: number | null;
}

/* ── dispatch ───────────────────────────────────────────────────────── */

export interface Vehicle {
  id: string;
  reg: string;
  kind: "Artic 13.6m" | "Rigid 18t" | "Rigid 12t" | "Van 3.5t";
  palletCap: number;
  weightCap: number; // kg payload
  tailLift: boolean;
  /** Where the vehicle is now (illustrative, not live GPS). */
  status: "yard" | "out" | "workshop";
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
}

export interface Route {
  id: string;
  code: string; // R07
  name: string; // "Kildare · Naas, Newbridge"
  region: Region;
  date: string;
  vehicleId?: string;
  driverId?: string;
  depart: string; // "05:30"
  /** Print state of the route's dispatch pack. */
  pack: PrintState;
  packAt?: string;
  released: boolean;
}

/* ── proof of delivery ──────────────────────────────────────────────── */

export type PodStage = "awaiting" | "scanned" | "attached" | "exception";

export interface Pod {
  id: string;
  jobId: string;
  kind: "paper" | "electronic";
  stage: PodStage;
  /** Scanned image name and page count. */
  scan?: string;
  pages?: number;
  scannedAt?: string;
  scannedBy?: string;
  /** What Pulse read off the signed docket. */
  read?: { recipient: string; signedAt: string; ref: string; pallets: number; condition: string; conf: "high" | "check" };
  attachedAt?: string;
  exception?: string;
  /** Customer reply prepared (simulated, never sent). */
  reply?: { at: string; to: string };
}

/* ── pricing ────────────────────────────────────────────────────────── */

export interface PriceExample {
  id: string;
  jobId: string;
  customerId: string;
  region: Region;
  town: string;
  pallets: number;
  weightKg: number;
  extras?: string;
  amount: number;
  date: string;
}

/* ── warehousing (Navitas, and one customer on Total Recall) ─────────── */

export type Zone = "Ambient" | "Chilled" | "Floor";

export interface Stock {
  palletId: string;
  sku: string;
  desc: string;
  customerId: string;
  location: string;
  zone: Zone;
  qty: number;
  unit: "cases" | "units" | "bags" | "rolls" | "cartons";
  batch?: string;
  expiry?: string;
  receivedOn: string;
  system: "navitas" | "totalrecall";
  state: "stored" | "allocated" | "picked" | "hold";
}

export interface WhOrder {
  id: string;
  kind: "in" | "out";
  customerId: string;
  ref: string;
  due: string; // ISO
  pallets: number;
  lines: number;
  picked: number;
  packed: number;
  status: "scheduled" | "arrived" | "receiving" | "received" | "picking" | "packed" | "loaded" | "dispatched";
  carrier: string;
  system: "navitas" | "totalrecall";
  jobId?: string;
  palletIds: string[];
}

export interface Movement {
  id: string;
  at: string;
  type: "receipt" | "putaway" | "pick" | "move" | "dispatch" | "hold";
  palletId: string;
  from?: string;
  to?: string;
  qty: number;
  ref: string;
  by: string;
  system: "navitas" | "totalrecall";
}

export interface WhException {
  id: string;
  kind: "temperature" | "short" | "damage" | "expiry" | "location";
  title: string;
  detail: string;
  palletId?: string;
  orderId?: string;
  raisedAt: string;
  severity: "high" | "medium" | "low";
  system: "navitas" | "totalrecall";
  /** Illustrative fixture readings for a temperature exception, °C. */
  readings?: number[];
  assignee?: string;
  state: "open" | "assigned" | "resolved";
  note?: string;
}

/* ── document storage (Total Recall) ─────────────────────────────────── */

export type BoxStatus = "stored" | "requested" | "retrieved" | "dispatched" | "returned";

export interface Custody {
  at: string;
  event: string;
  by: string;
  where: string;
}

export interface Box {
  id: string; // BX-10482
  barcode: string;
  customerId: string;
  desc: string;
  dept: string;
  location: { store: string; aisle: string; bay: string; level: string };
  status: BoxStatus;
  receivedOn: string;
  retention: string;
  custody: Custody[];
}

export interface StoreRequest {
  id: string;
  kind: "retrieval" | "collection" | "return" | "intake";
  customerId: string;
  boxIds: string[];
  boxes: number; // count, for collections of new boxes
  requestedAt: string;
  dueBy: string;
  via: "Total Recall portal" | "Email" | "Phone";
  by: string;
  urgency: "standard" | "urgent";
  state: "open" | "assigned" | "in-progress" | "done";
  assignee?: string;
  run?: string;
  note?: string;
}

/* ── activity ───────────────────────────────────────────────────────── */

export interface OpsEvent {
  id: string;
  at: string;
  sys: SystemId;
  actor: string;
  /** "agent" events come from one of the five agents. */
  kind: "person" | "agent" | "system";
  text: string;
  division: Division | "finance";
  ref?: { page: OpsPage; id: string; label: string };
  /** Simulated: Pulse did not touch a real system. */
  simulated?: boolean;
}

export type OpsPage = "Transport" | "Dispatch" | "Pricing" | "POD" | "Warehousing" | "Storage" | "Customers" | "Finance";

export type ViewMode = "management" | "operations";

export interface OpsUi {
  transportTab: "intake" | "all" | "review" | "exceptions";
  inboundId: string | null;
  jobId: string | null; // job open in a drawer, on any page
  dispatchRoute: string | null;
  pricingTab: "queue" | "batch";
  pricingJob: string | null;
  podTab: "awaiting" | "received" | "exceptions" | "archive";
  podQuery: string;
  podId: string | null;
  whTab: "overview" | "in" | "out" | "stock" | "exceptions";
  whFocus: string | null; // order, pallet or exception id
  storageTab: "requests" | "boxes" | "collections";
  boxId: string | null;
  requestId: string | null;
  customerId: string | null;
  financeTab: "readiness" | "leakage" | "sage";
}

export interface OpsState {
  customers: Customer[];
  inbound: Inbound[];
  drafts: Draft[];
  jobs: Job[];
  vehicles: Vehicle[];
  drivers: Driver[];
  routes: Route[];
  pods: Pod[];
  examples: PriceExample[];
  stock: Stock[];
  orders: WhOrder[];
  movements: Movement[];
  whExceptions: WhException[];
  boxes: Box[];
  requests: StoreRequest[];
  activity: OpsEvent[];
  /** Sage posting batches (simulated). */
  sageBatches: { id: string; at: string; jobs: number; value: number }[];
  /** Staff who can be assigned work. */
  staff: { id: string; name: string; role: string; team: Division | "office" | "finance" }[];
  view: ViewMode;
  ui: OpsUi;
  seq: number;
}
