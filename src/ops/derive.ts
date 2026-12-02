/* Every number the Cappoquin pages show is worked out here from the shared store, so the
   Home summaries, Dispatch, Pricing, POD and Finance always agree. Cached per state. */

import { BAND, ZONES, modelPrice, rateFor } from "./seed";
import { day, dayDiff, ymdOf } from "./time";
import type { Customer, Job, OpsState, PriceExample, Route, Vehicle, Zone } from "./types";

/* ── readiness ──────────────────────────────────────────────────────── */

export interface Readiness {
  ready: boolean;
  reasons: string[];
  /** The docket checklist for a job that needs the customer's own paperwork. */
  checklist: { label: string; done: boolean; state?: string }[];
}

export function readiness(j: Job, s: OpsState): Readiness {
  const reasons: string[] = [];
  const route = j.routeId ? s.routes.find((r) => r.id === j.routeId) : undefined;
  if (!route) reasons.push("Not on a run");
  if (j.weightKg == null) reasons.push("Weight not confirmed");
  if (route && !route.driverId) reasons.push("Run has no driver");
  const checklist: Readiness["checklist"] = [];
  if (j.docs.required) {
    const returnNeeded = j.docs.copies >= 2;
    checklist.push({ label: "Original document received", done: j.docs.original });
    checklist.push({ label: "Customer copy prepared", done: j.docs.customerCopy });
    if (returnNeeded) checklist.push({ label: "Return POD copy prepared", done: j.docs.returnCopy });
    checklist.push({ label: "Print status", done: j.docs.print === "printed", state: printLabel(j.docs.print) });
    if (!j.docs.original) reasons.push("Customer docket not received");
    else if (!j.docs.customerCopy || (returnNeeded && !j.docs.returnCopy)) reasons.push("Docket copies not prepared");
    else if (j.docs.print === "requested") reasons.push("Print requested, not confirmed");
    else if (j.docs.print !== "printed") reasons.push("Docket copies not printed");
  }
  for (const e of j.exceptions) if (!reasons.some((r) => r.toLowerCase() === e.toLowerCase()) && !/docket not received/i.test(e)) reasons.push(e);
  if (j.docs.required) checklist.push({ label: "Ready for dispatch", done: reasons.length === 0 });
  return { ready: reasons.length === 0, reasons, checklist };
}

export const printLabel = (p: string) =>
  p === "printed" ? "Confirmed printed" : p === "requested" ? "Print requested" : p === "prepared" ? "Prepared" : "Not prepared";

/* ── pricing ────────────────────────────────────────────────────────── */

export interface Suggestion {
  /** "rate" = the customer's agreed rate; "template" = the regular template; "comparables" = illustrative suggestion. */
  basis: "rate" | "template" | "comparables";
  amount: number;
  /** Agreed or template amount, when the customer has one. */
  agreed: number | null;
  comparables: (PriceExample & { score: number })[];
  spread: [number, number] | null;
  note: string;
}

export function suggest(j: Job, s: OpsState): Suggestion {
  const c = s.customers.find((x) => x.id === j.customerId)!;
  const agreed = rateFor(c, j.region, j.pallets);
  const scored = s.examples
    .filter((e) => e.jobId !== j.id)
    .map((e) => {
      let score = 0;
      if (e.customerId === j.customerId) score += 3;
      if (e.region === j.region) score += 2;
      if (BAND[e.region] === BAND[j.region]) score += 1;
      score -= Math.abs(e.pallets - j.pallets);
      score += !!e.extras === !!j.extras ? 2 : -2;
      return { ...e, score };
    })
    .filter((e) => e.score >= 2)
    .sort((a, b) => b.score - a.score || b.date.localeCompare(a.date))
    .slice(0, 5);
  if (!j.irregular && agreed != null) {
    return { basis: c.pricing.kind === "rate" ? "rate" : "template", amount: agreed, agreed, comparables: scored.slice(0, 3), spread: null,
      note: c.pricing.kind === "rate" ? "Customer-agreed rate: " + c.pricing.note : "Regular template: " + c.pricing.note };
  }
  if (scored.length >= 3) {
    const amounts = scored.map((e) => e.amount).sort((a, b) => a - b);
    const median = amounts[Math.floor(amounts.length / 2)];
    return { basis: "comparables", amount: Math.round(median / 5) * 5, agreed, comparables: scored, spread: [amounts[0], amounts[amounts.length - 1]],
      note: "Illustrative suggestion: the middle of " + scored.length + " comparable jobs Thomas approved. Not a tariff." };
  }
  const model = Math.round(modelPrice(j.region, j.pallets, j.weightKg || 0, !!j.extras) / 5) * 5;
  return { basis: "comparables", amount: model, agreed, comparables: scored, spread: null,
    note: "Few comparable jobs. Illustrative figure from distance and pallets only; price by hand." };
}

/* ── routes ─────────────────────────────────────────────────────────── */

export interface RouteLoad {
  route: Route;
  vehicle?: Vehicle;
  driver?: string;
  jobs: Job[];
  pallets: number;
  kg: number;
  palletCap: number;
  kgCap: number;
  /** Over the illustrative capacity: shown as a warning, never as a validated check. */
  over: boolean;
  ready: number;
  docketJobs: number;
  copies: number;
}

export function routeLoad(r: Route, s: OpsState): RouteLoad {
  const vehicle = s.vehicles.find((v) => v.id === r.vehicleId);
  const jobs = s.jobs.filter((j) => j.routeId === r.id).sort((a, b) => (a.stop || 0) - (b.stop || 0));
  const pallets = jobs.reduce((t, j) => t + j.pallets, 0);
  const kg = jobs.reduce((t, j) => t + (j.weightKg || 0), 0);
  const palletCap = vehicle?.palletCap || 0;
  const kgCap = vehicle?.weightCap || 0;
  const docketJobs = jobs.filter((j) => j.docs.required);
  return {
    route: r, vehicle, driver: s.drivers.find((d) => d.id === r.driverId)?.name, jobs, pallets, kg, palletCap, kgCap,
    over: pallets > palletCap || kg > kgCap,
    ready: jobs.filter((j) => readiness(j, s).ready).length,
    docketJobs: docketJobs.length,
    copies: docketJobs.reduce((t, j) => t + j.docs.copies, 0),
  };
}

/** Simulated grouping: same area first, then the run with the most room. Thomas decides. */
export function suggestRoute(j: Job, s: OpsState): { route: Route; after: { pallets: number; kg: number; cap: number }; why: string } | null {
  const options = s.routes
    .filter((r) => r.date === j.date && r.region === j.region && !r.released)
    .map((r) => routeLoad(r, s))
    .filter((l) => l.pallets + j.pallets <= l.palletCap && l.kg + (j.weightKg || 0) <= l.kgCap)
    .sort((a, b) => a.pallets / a.palletCap - b.pallets / b.palletCap);
  const best = options.find((o) => o.jobs.some((x) => x.delivery.town === j.delivery.town)) || options[0];
  if (!best) return null;
  const sameTown = best.jobs.filter((x) => x.delivery.town === j.delivery.town).length;
  return {
    route: best.route,
    after: { pallets: best.pallets + j.pallets, kg: best.kg + (j.weightKg || 0), cap: best.palletCap },
    why: (sameTown ? sameTown + " other stop" + (sameTown === 1 ? "" : "s") + " in " + j.delivery.town + ". " : "Same area. ") +
      (best.pallets + j.pallets) + " of " + best.palletCap + " pallets after",
  };
}

/* ── the whole picture ──────────────────────────────────────────────── */

const cache = new WeakMap<OpsState, Derived>();

export type Derived = ReturnType<typeof compute>;

export function derive(s: OpsState): Derived {
  let d = cache.get(s);
  if (!d) {
    d = compute(s);
    cache.set(s, d);
  }
  return d;
}

function compute(s: OpsState) {
  const today = day(0);
  const tomorrow = day(1);
  const jobs = s.jobs;
  const deliveredToday = jobs.filter((j) => j.date === today && j.status === "delivered");
  const outToday = jobs.filter((j) => j.date === today && j.status === "out");
  const tomorrowJobs = jobs.filter((j) => j.date === tomorrow);
  const dayRun = deliveredToday.length + outToday.length + tomorrowJobs.length;

  const ready = new Map<string, Readiness>();
  for (const j of tomorrowJobs) ready.set(j.id, readiness(j, s));
  const readyJobs = tomorrowJobs.filter((j) => ready.get(j.id)!.ready);
  const unallocated = tomorrowJobs.filter((j) => !j.routeId);
  const notReady = tomorrowJobs.filter((j) => !ready.get(j.id)!.ready);
  const reasonCounts = new Map<string, number>();
  for (const j of notReady) for (const r of ready.get(j.id)!.reasons) reasonCounts.set(r, (reasonCounts.get(r) || 0) + 1);

  const tomorrowRoutes = s.routes.filter((r) => r.date === tomorrow).map((r) => routeLoad(r, s));
  const todayRoutes = s.routes.filter((r) => r.date === today).map((r) => routeLoad(r, s));

  // Intake
  const inboxNew = s.inbound.filter((i) => i.kind === "email" && i.state === "new");
  const drafts = s.drafts.filter((d) => d.status === "review");
  const reviewQueue = drafts.filter((d) => !d.issues.some((i) => i.blocking));
  const intakeExceptions = s.inbound.filter((i) => i.state === "exception" || (i.state === "new" && (i.scenario === "missing-weight")));

  // Transport exceptions: blocking things on tomorrow's jobs, plus intake holds.
  const jobExceptions = tomorrowJobs.filter((j) => j.exceptions.length > 0 || j.weightKg == null || (j.docs.required && !j.docs.original));

  // Pricing
  const delivered = jobs.filter((j) => j.status === "delivered");
  const unpriced = delivered.filter((j) => !j.price);
  const pricingQueue = unpriced.filter((j) => j.irregular).sort((a, b) => {
    // Oldest first, but the most recent irregular delivery of today leads the evening queue.
    if (!!a.rich !== !!b.rich) return a.rich ? -1 : 1;
    return (a.deliveredAt || "").localeCompare(b.deliveredAt || "");
  });
  const batchable = unpriced.filter((j) => !j.irregular);
  const batches = groupBy(batchable, (j) => j.customerId)
    .map(([cid, list]) => ({ customer: s.customers.find((c) => c.id === cid)!, jobs: list, total: list.reduce((t, j) => t + (suggest(j, s).agreed || 0), 0) }))
    .sort((a, b) => b.jobs.length - a.jobs.length);
  const pricedToday = jobs.filter((j) => j.price && ymdOf(j.price.at) === today);

  // POD
  const pods = s.pods;
  const podAwaiting = pods.filter((p) => p.stage === "awaiting");
  const podReceived = pods.filter((p) => p.stage === "scanned");
  const podExceptions = pods.filter((p) => p.stage === "exception");
  const podArchive = pods.filter((p) => p.stage === "attached");
  const podAwaitingOld = podAwaiting.filter((p) => { const j = jobs.find((x) => x.id === p.jobId); return j && dayDiff(j.date) < 0; });

  // Finance (operational billing readiness, never revenue or profit)
  const priced = jobs.filter((j) => j.price && !j.invoiced);
  const podOk = (j: Job) => j.pod === "attached";
  const readyToInvoice = priced.filter(podOk);
  const podBlocking = priced.filter((j) => !podOk(j));
  const unpricedValue = unpriced.reduce((t, j) => t + suggest(j, s).amount, 0);
  const unpricedOld = unpriced.filter((j) => dayDiff(j.date) <= -2);
  const approvedValueToday = pricedToday.reduce((t, j) => t + (j.price?.amount || 0), 0);

  // Warehouse
  const goodsIn = s.orders.filter((o) => o.kind === "in");
  const goodsOut = s.orders.filter((o) => o.kind === "out");
  const zones = (Object.keys(ZONES) as Zone[]).map((z) => {
    const used = s.stock.filter((st) => st.zone === z).length;
    return { zone: z, label: ZONES[z].label, used, capacity: ZONES[z].capacity, pct: used / ZONES[z].capacity };
  });
  const whUsed = zones.reduce((t, z) => t + z.used, 0);
  const whCap = zones.reduce((t, z) => t + z.capacity, 0);
  const whOpen = s.whExceptions.filter((e) => e.state !== "resolved");
  const pickLines = goodsOut.filter((o) => o.status === "picking" || o.status === "scheduled").reduce((t, o) => t + o.lines, 0);
  const pickedLines = goodsOut.filter((o) => o.status === "picking" || o.status === "scheduled").reduce((t, o) => t + o.picked, 0);

  // Document storage
  const storageCustomers = s.customers.filter((c) => c.divisions.includes("storage"));
  const boxesHeld = storageCustomers.reduce((t, c) => t + (c.boxesHeld || 0), 0);
  const openRequests = s.requests.filter((r) => r.state !== "done");
  const retrievals = openRequests.filter((r) => r.kind === "retrieval");
  const collections = openRequests.filter((r) => r.kind === "collection");
  const receivedToday = s.requests.filter((r) => r.kind === "intake" && r.state === "done").reduce((t, r) => t + r.boxes, 0);
  const urgent = openRequests.filter((r) => r.urgency === "urgent");

  return {
    today, tomorrow, dayRun,
    transport: {
      tomorrowJobs, deliveredToday, outToday, readyJobs, notReady, unallocated, ready, reasonCounts,
      jobExceptions, inboxNew, drafts, reviewQueue, intakeExceptions,
    },
    routes: { tomorrow: tomorrowRoutes, today: todayRoutes, noDriver: tomorrowRoutes.filter((r) => !r.route.driverId) },
    pricing: { unpriced, queue: pricingQueue, batchable, batches, pricedToday },
    pod: { awaiting: podAwaiting, received: podReceived, exceptions: podExceptions, archive: podArchive, awaitingOld: podAwaitingOld },
    finance: { priced, readyToInvoice, podBlocking, unpricedValue, unpricedOld, approvedValueToday,
      readyValue: readyToInvoice.reduce((t, j) => t + (j.price?.amount || 0), 0),
      blockedValue: podBlocking.reduce((t, j) => t + (j.price?.amount || 0), 0) },
    warehouse: { goodsIn, goodsOut, zones, used: whUsed, capacity: whCap, open: whOpen, pickLines, pickedLines },
    storage: { customers: storageCustomers, boxesHeld, openRequests, retrievals, collections, receivedToday, urgent },
  };
}

function groupBy<T>(list: T[], key: (t: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const t of list) {
    const k = key(t);
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(t);
  }
  return [...m.entries()];
}

/* ── search ─────────────────────────────────────────────────────────── */

/** Find jobs by customer reference, job number, Eureka number, destination, recipient or date. */
export function searchJobs(s: OpsState, q: string, list: Job[] = s.jobs): Job[] {
  const t = q.trim().toLowerCase();
  if (!t) return list;
  const words = t.split(/\s+/);
  return list.filter((j) => {
    const c = s.customers.find((x) => x.id === j.customerId);
    const hay = [j.id, j.eurekaId, j.ref, j.delivery.name, j.delivery.town, j.delivery.county, j.recipient, j.date, c?.name, c?.short]
      .filter(Boolean).join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export const customerName = (s: OpsState, id: string) => s.customers.find((c) => c.id === id)?.short || id;
export const customerById = (s: OpsState, id: string): Customer | undefined => s.customers.find((c) => c.id === id);
