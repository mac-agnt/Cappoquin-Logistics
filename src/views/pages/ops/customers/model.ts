/* What the Customers page knows about each customer, read from the shared ops store in one
   pass. Counts that also appear on other pages (unpriced, tomorrow, priced and not posted)
   come from derive() so they agree with Pricing, Dispatch and Finance. */

import { derive } from "../../../../ops/derive";
import { dayDiff } from "../../../../ops/time";
import type {
  Customer, Division, Inbound, Job, OpsEvent, OpsPage, OpsState, OpsUi, Pod, StoreRequest, WhException, WhOrder, Zone,
} from "../../../../ops/types";

export const DIV_LABEL: Record<Division, string> = { transport: "Transport", warehouse: "Warehousing", storage: "Document storage" };

export interface CustIndex {
  jobs: Job[];
  tomorrow: Job[];
  /** Delivered or out on the road in the last seven days, newest first. */
  recent: Job[];
  unpriced: Job[];
  /** Priced, not yet posted to Sage. */
  pricedOpen: Job[];
  podsOut: { pod: Pod; job: Job }[];
  docketsMissing: Job[];
  stock: number;
  zones: Partial<Record<Zone, number>>;
  stockSystem: "navitas" | "totalrecall" | null;
  orders: WhOrder[];
  allOrders: WhOrder[];
  whEx: WhException[];
  allWhEx: WhException[];
  requests: StoreRequest[];
  allRequests: StoreRequest[];
  inbound: Inbound[];
  newInbound: number;
}

const blank = (): CustIndex => ({
  jobs: [], tomorrow: [], recent: [], unpriced: [], pricedOpen: [], podsOut: [], docketsMissing: [],
  stock: 0, zones: {}, stockSystem: null, orders: [], allOrders: [], whEx: [], allWhEx: [], requests: [], allRequests: [],
  inbound: [], newInbound: 0,
});

const cache = new WeakMap<OpsState, Map<string, CustIndex>>();

export function indexCustomers(s: OpsState): Map<string, CustIndex> {
  const hit = cache.get(s);
  if (hit) return hit;
  const d = derive(s);
  const m = new Map<string, CustIndex>();
  for (const c of s.customers) m.set(c.id, blank());
  const of = (id: string) => {
    let x = m.get(id);
    if (!x) {
      x = blank();
      m.set(id, x);
    }
    return x;
  };

  const jobById = new Map<string, Job>();
  for (const j of s.jobs) {
    jobById.set(j.id, j);
    const x = of(j.customerId);
    x.jobs.push(j);
    const diff = dayDiff(j.date);
    if ((j.status === "delivered" || j.status === "out") && diff <= 0 && diff >= -7) x.recent.push(j);
    if (j.docs.required && !j.docs.original && j.status !== "delivered" && j.status !== "out") x.docketsMissing.push(j);
  }
  for (const j of d.transport.tomorrowJobs) of(j.customerId).tomorrow.push(j);
  for (const j of d.pricing.unpriced) of(j.customerId).unpriced.push(j);
  for (const j of d.finance.priced) of(j.customerId).pricedOpen.push(j);
  for (const p of s.pods) {
    if (p.stage === "attached") continue;
    const j = jobById.get(p.jobId);
    if (j) of(j.customerId).podsOut.push({ pod: p, job: j });
  }

  const palletOwner = new Map<string, string>();
  for (const st of s.stock) {
    palletOwner.set(st.palletId, st.customerId);
    const x = of(st.customerId);
    x.stock++;
    x.zones[st.zone] = (x.zones[st.zone] || 0) + 1;
    x.stockSystem = st.system;
  }
  const orderOwner = new Map<string, string>();
  for (const o of s.orders) {
    orderOwner.set(o.id, o.customerId);
    const x = of(o.customerId);
    x.allOrders.push(o);
    const done = o.kind === "in" ? o.status === "received" : o.status === "dispatched";
    if (!done) x.orders.push(o);
  }
  for (const e of s.whExceptions) {
    const owner = (e.palletId && palletOwner.get(e.palletId)) || (e.orderId && orderOwner.get(e.orderId));
    if (!owner) continue;
    const x = of(owner);
    x.allWhEx.push(e);
    if (e.state !== "resolved") x.whEx.push(e);
  }
  for (const r of s.requests) {
    const x = of(r.customerId);
    x.allRequests.push(r);
    if (r.state !== "done") x.requests.push(r);
  }
  for (const i of s.inbound) {
    const x = of(i.customerId);
    x.inbound.push(i);
    if (i.kind === "email" && i.state === "new") x.newInbound++;
  }

  const stamp = (j: Job) => j.deliveredAt || j.date + "T12:00:00";
  for (const x of m.values()) {
    x.recent.sort((a, b) => stamp(b).localeCompare(stamp(a)));
    x.unpriced.sort((a, b) => stamp(a).localeCompare(stamp(b)));
    x.inbound.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
    x.podsOut.sort((a, b) => a.job.date.localeCompare(b.job.date));
  }
  cache.set(s, m);
  return m;
}

const n = (k: number, one: string, many = one + "s") => k + " " + (k === 1 ? one : many);

/** The one or two things open for a customer, for the list. Things that need a person first. */
export function hintFor(c: Customer, x: CustIndex | undefined): string {
  if (!x) return "Nothing open";
  const urgent = x.requests.filter((r) => r.urgency === "urgent").length;
  const parts = [
    x.newInbound ? n(x.newInbound, "new email") : "",
    urgent ? n(urgent, "urgent request") : "",
    x.docketsMissing.length ? n(x.docketsMissing.length, "docket") + " missing" : "",
    x.whEx.length ? n(x.whEx.length, "warehouse exception") : "",
    x.podsOut.length ? n(x.podsOut.length, "POD") + " outstanding" : "",
    x.unpriced.length ? x.unpriced.length + " to price" : "",
    x.requests.length - urgent ? n(x.requests.length - urgent, "open request") : "",
    x.tomorrow.length ? x.tomorrow.length + " jobs tomorrow" : "",
  ].filter(Boolean);
  void c;
  return parts.length ? parts.slice(0, 2).join(", ") : "Nothing open";
}

/* ── communications ─────────────────────────────────────────────────── */

const fold = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Words that name this customer in free text and no other customer. */
function namesFor(s: OpsState, c: Customer): string[] {
  const words = [c.short, c.name];
  const first = (x: Customer, k: number) => fold(x.short).split(/\s+/).slice(0, k).join(" ");
  for (const k of [1, 2]) {
    const mine = first(c, k);
    if (k === 1 && mine.length < 5) continue;
    if (!s.customers.some((o) => o.id !== c.id && (first(o, k) === mine || fold(o.name).startsWith(mine)))) {
      words.push(c.short.split(/\s+/).slice(0, k).join(" "));
      break;
    }
  }
  return [...new Set(words.map(fold))];
}

/** Activity events about this customer: anything that points at one of its records, or names it. */
export function eventsFor(s: OpsState, c: Customer, x: CustIndex): OpsEvent[] {
  const ids = new Set<string>([c.id]);
  for (const j of x.jobs) {
    ids.add(j.id);
    if (j.podId) ids.add(j.podId);
  }
  for (const i of x.inbound) ids.add(i.id);
  for (const r of x.allRequests) ids.add(r.id);
  for (const o of x.allOrders) ids.add(o.id);
  for (const e of x.allWhEx) ids.add(e.id);
  for (const b of s.boxes) if (b.customerId === c.id) ids.add(b.id);
  const names = namesFor(s, c).map((w) => new RegExp("(^|[^\\p{L}])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^\\p{L}])", "u"));
  return s.activity.filter((e) => (e.ref && ids.has(e.ref.id)) || names.some((re) => re.test(fold(e.text))));
}

/** Where an Activity reference opens. */
export function refTarget(s: OpsState, ref: NonNullable<OpsEvent["ref"]>): { page: OpsPage; ui: Partial<OpsUi> } | { job: string } {
  const id = ref.id;
  if (/^PJ-/.test(id)) return { job: id };
  switch (ref.page) {
    case "Transport":
      return { page: "Transport", ui: id.startsWith("IN-") ? { transportTab: "intake", inboundId: id } : { transportTab: "all" } };
    case "Dispatch":
      return { page: "Dispatch", ui: id.includes(":R") ? { dispatchRoute: id } : {} };
    case "Pricing":
      return { page: "Pricing", ui: { pricingTab: "batch" } };
    case "POD": {
      const p = s.pods.find((q) => q.id === id);
      if (p) return { page: "POD", ui: { podId: id, podTab: podTabOf(p.stage) } };
      const tab = (["awaiting", "received", "exceptions", "archive"] as const).find((t) => t === id);
      return { page: "POD", ui: tab ? { podTab: tab } : {} };
    }
    case "Warehousing":
      return {
        page: "Warehousing",
        ui: id.startsWith("WX-") ? { whTab: "exceptions", whFocus: id } : id.startsWith("GI-") ? { whTab: "in", whFocus: id } : id.startsWith("GO-") ? { whTab: "out", whFocus: id } : { whFocus: id },
      };
    case "Storage": {
      const r = s.requests.find((q) => q.id === id);
      if (r) return { page: "Storage", ui: { storageTab: storageTabOf(r), requestId: id } };
      return { page: "Storage", ui: id.startsWith("BX-") ? { storageTab: "boxes", boxId: id } : {} };
    }
    case "Customers":
      return { page: "Customers", ui: { customerId: id } };
    case "Finance":
      return { page: "Finance", ui: { financeTab: "sage" } };
  }
  return { page: ref.page, ui: {} };
}

export const podTabOf = (stage: Pod["stage"]): OpsUi["podTab"] =>
  stage === "awaiting" ? "awaiting" : stage === "scanned" ? "received" : stage === "exception" ? "exceptions" : "archive";

export const storageTabOf = (r: StoreRequest): OpsUi["storageTab"] => (r.kind === "collection" || r.kind === "intake" ? "collections" : "requests");
