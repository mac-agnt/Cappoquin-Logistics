/* The Cappoquin ops store: one shared state for every operational page, Home, the Island and
   Helios. Pages read it with useOps() and change it only through the actions below, so a job
   approved in Transport shows up in Dispatch, a price saved in Pricing moves Finance, and every
   change writes an Activity event. Frontend only: it lasts for the session and resets on reload.
   Nothing here talks to Eureka, Navitas, Total Recall, Sage, email or a printer. */

import { useSyncExternalStore } from "react";
import { seed, OWNER_NAME } from "./seed";
import { isoNow, ymdOf, day } from "./time";
import type {
  Place,
  Draft, DraftIssue, Field, FieldKey, Inbound, Job, OpsEvent, OpsPage, OpsState, OpsUi, PriceMethod, PrintState, ViewMode,
} from "./types";

let state: OpsState = seed();
const listeners = new Set<() => void>();

export function getOps(): OpsState {
  return state;
}

function commit(next: OpsState) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
export { subscribe as subscribeOps };

/** The whole ops state. Re-renders on any change; derive totals with derive.ts. */
export function useOps(): OpsState {
  return useSyncExternalStore(subscribe, getOps, getOps);
}

/* ── navigation ─────────────────────────────────────────────────────── */

type Navigate = (page: string, extra?: Record<string, unknown>) => void;
let navigate: Navigate | null = null;

/** AppShell binds Pulse's own router here so any page, answer or agent can open a record. */
export function bindNavigator(fn: Navigate) {
  navigate = fn;
}

/** Open an ops page, optionally on a tab or a record. */
export function openOps(page: OpsPage, ui?: Partial<OpsUi>) {
  if (ui) setUi(ui);
  navigate?.(page);
}

/** Open any Pulse page by its rail key (Home, Brief, Agents, Records, Work, Activity, Settings, Dashboard...). */
export function openPage(page: string, extra?: Record<string, unknown>) {
  navigate?.(page, extra);
}

export function setUi(patch: Partial<OpsUi>) {
  commit({ ...state, ui: { ...state.ui, ...patch } });
}

export function setView(view: ViewMode) {
  commit({ ...state, view });
}

/* ── helpers ────────────────────────────────────────────────────────── */

const ME = OWNER_NAME;
let EV = 1000;

function event(e: Omit<OpsEvent, "id" | "at"> & { at?: string }): OpsEvent {
  return { id: "EV-" + EV++, at: e.at || isoNow(), ...e };
}

function withEvents(next: Partial<OpsState>, events: OpsEvent[]): OpsState {
  return { ...state, ...next, activity: events.concat(next.activity || state.activity) };
}

function patchJob(jobs: Job[], id: string, fn: (j: Job) => Job): Job[] {
  return jobs.map((j) => (j.id === id ? fn(j) : j));
}

export const customerOf = (id: string) => state.customers.find((c) => c.id === id)!;
export const jobById = (id: string) => state.jobs.find((j) => j.id === id);

/* New ids continue above the highest seeded one, so a new job never shares an id with an old one. */
const maxOf = (ids: string[], re: RegExp, floor: number) =>
  ids.reduce((m, id) => { const n = Number(re.exec(id)?.[1]); return Number.isFinite(n) && n > m ? n : m; }, floor);
let jobSeq = 0;
let eurekaSeq = 0;
function nextIds() {
  jobSeq = Math.max(jobSeq, maxOf(state.jobs.map((j) => j.id), /^PJ-(\d+)$/, 258900) + 1);
  eurekaSeq = Math.max(eurekaSeq, maxOf(state.jobs.map((j) => j.eurekaId || ""), /^E(\d+)$/, 775100) + 1);
  return { id: "PJ-" + jobSeq++, eurekaId: "E" + eurekaSeq++ };
}
let draftSeq = 2201;

/* ── intake ─────────────────────────────────────────────────────────── */

const FIELD_LABEL: Record<FieldKey, string> = {
  customer: "Customer", ref: "Customer reference", collection: "Collection address", delivery: "Delivery address",
  date: "Requested delivery", pallets: "Pallets", dims: "Dimensions", weight: "Weight", extras: "Additional pieces",
  instructions: "Special instructions", docs: "Required documents",
};

const placeText = (p: { name: string; line: string; town: string; county: string; eircode?: string }) =>
  [p.name, p.line, p.town + ", Co. " + p.county, p.eircode].filter(Boolean).join("\n");

/** Reads an edited address back into a place. Unchanged or unreadable text keeps the extracted place. */
function readPlace(text: string, fallback: Place): { place: Place; read: boolean } {
  if (text.trim() === placeText(fallback).trim()) return { place: fallback, read: true };
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  // The town line reads "Town, Co. County" and comes after the name and at least one street line.
  const townAt = lines.findIndex((l, i) => i >= 2 && /,\s*co\.?\s+\S/i.test(l));
  if (townAt < 2) return { place: fallback, read: false };
  const [town, county] = lines[townAt].split(/,\s*co\.?\s+/i).map((x) => x.trim());
  if (!town || !county) return { place: fallback, read: false };
  return { place: { name: lines[0], line: lines.slice(1, townAt).join(", "), town, county, eircode: lines[townAt + 1] }, read: true };
}

/** Reads an edited "YYYY-MM-DD · window" back. Unreadable text keeps the extracted date. */
function readDate(text: string, date: string, window?: string): { date: string; window?: string; read: boolean } {
  const m = text.trim().match(/^(\d{4}-\d{2}-\d{2})(?:\s*·\s*(.+))?$/);
  if (!m || Number.isNaN(Date.parse(m[1]))) return { date, window, read: false };
  return { date: m[1], window: m[2]?.trim() || undefined, read: true };
}

/** Turns an inbound email into a reviewable draft. Values come from the extraction fixture;
    weight totals are multiplied out, never guessed, and a missing critical value blocks approval. */
export function processInbound(inboundId: string): string | null {
  const ib = state.inbound.find((i) => i.id === inboundId);
  if (!ib || !ib.extraction) return null;
  if (ib.draftId) return ib.draftId;
  const x = ib.extraction;
  const c = customerOf(ib.customerId);
  const conf = (k: FieldKey) => x.conf[k] || "high";
  const f = (key: FieldKey, value: string, critical = false): Field => ({
    key, label: FIELD_LABEL[key], value, conf: value ? conf(key) : "missing", source: x.sources[key] || "Email body", note: x.notes[key], critical,
  });
  const weightText = x.weightKg == null ? "" : x.perPalletKg
    ? x.pallets + " × " + x.perPalletKg.toLocaleString("en-IE") + " kg = " + x.weightKg.toLocaleString("en-IE") + " kg"
    : x.weightKg.toLocaleString("en-IE") + " kg";
  const fields: Field[] = [
    f("customer", c.name + " (" + c.accountRef + ")"),
    f("ref", x.ref, true),
    f("collection", placeText(x.collection), true),
    f("delivery", placeText(x.delivery), true),
    f("date", x.date + (x.window ? " · " + x.window : ""), true),
    f("pallets", String(x.pallets), true),
    f("dims", x.dims ? x.dims + (x.heightMm ? " × " + x.heightMm.toLocaleString("en-IE") + " mm high" : " · height not stated") : ""),
    f("weight", weightText, true),
    f("extras", x.extras || "None"),
    f("instructions", x.instructions || "None"),
    f("docs", c.docket.required ? c.docket.template + " × " + c.docket.copies + (c.docket.returnPod ? ", signed copy returned" : "") : "Electronic POD only"),
  ];
  if (!x.extras) fields.find((q) => q.key === "extras")!.conf = "high";
  if (!x.instructions) fields.find((q) => q.key === "instructions")!.conf = "high";
  const issues: DraftIssue[] = [];
  for (const q of fields) {
    if (q.conf === "missing" && q.critical) issues.push({ key: q.key, text: q.label + " is missing. " + (q.note || "Ask the customer."), blocking: true });
    else if (q.conf === "inferred") issues.push({ key: q.key, text: q.label + ": " + (q.note || "inferred, worth a glance."), blocking: false });
  }
  // Duplicate check: same customer account, same reference, same delivery town.
  const dup = state.jobs.find((j) => j.customerId === ib.customerId && j.ref === x.ref && j.delivery.town === x.delivery.town);
  if (dup) issues.unshift({ key: "duplicate", text: "Matches " + dup.id + " (" + (dup.source === "api" ? "created by API" : "booked " + (dup.source === "portal" ? "through the portal" : "by email")) + "). Pulse will not create a second job.", blocking: true });

  const id = "DR-" + draftSeq++;
  const draft: Draft = { id, inboundId, customerId: ib.customerId, createdAt: isoNow(), fields, issues, status: "review", totalKg: x.weightKg };
  const nextState: InboundState = dup ? (ib.scenario === "api-docket" ? "matched" : "duplicate") : issues.some((i) => i.blocking) ? "exception" : "draft";
  commit(withEvents({
    drafts: [draft, ...state.drafts],
    inbound: state.inbound.map((i) => (i.id === inboundId ? { ...i, state: nextState, draftId: id, read: true, matchJobId: dup?.id || i.matchJobId } : i)),
  }, [event({
    sys: "pulse", actor: "Job Intake Agent", kind: "agent", division: "transport",
    text: dup ? "Read " + ib.subject + ": matches existing job " + dup.id + ", no new job"
      : issues.some((i) => i.blocking) ? "Drafted " + x.ref + " from " + c.short + "'s email. Held: " + issues.filter((i) => i.blocking).map((i) => FIELD_LABEL[i.key as FieldKey] || "duplicate").join(", ").toLowerCase() + " missing"
      : "Drafted " + x.ref + " from " + c.short + "'s email, " + fields.filter((q) => q.conf === "high").length + " of " + fields.length + " fields read with confidence",
    ref: { page: "Transport", id: inboundId, label: ib.id },
  })]));
  return id;
}
type InboundState = Inbound["state"];

/** Edit a draft field. Typed values count as "edited" and clear the matching issue. */
export function editDraftField(draftId: string, key: FieldKey, value: string) {
  const d = state.drafts.find((x) => x.id === draftId);
  if (!d) return;
  const fields = d.fields.map((f) => (f.key === key ? { ...f, value, conf: value.trim() ? ("edited" as const) : ("missing" as const) } : f));
  let totalKg = d.totalKg;
  if (key === "weight") {
    const n = parseWeight(value, Number(fields.find((f) => f.key === "pallets")?.value || 0));
    totalKg = n;
  }
  // An edit only clears its issue when the new value is usable: a critical field can't be
  // blanked, and a weight Pulse can't read stays blocking. Nothing is guessed.
  const field = fields.find((f) => f.key === key);
  const empty = !value.trim();
  const unreadable = key === "weight" && !empty && totalKg == null;
  let issues = d.issues.filter((i) => i.key !== key);
  if (field?.critical && (empty || unreadable))
    issues = [...issues, { key, text: unreadable ? FIELD_LABEL[key] + " could not be read. Enter it in kilograms, for example 400 kg per pallet." : FIELD_LABEL[key] + " is missing. Ask the customer.", blocking: true }];
  const blocked = issues.some((q) => q.blocking);
  commit({
    ...state,
    drafts: state.drafts.map((x) => (x.id === draftId ? { ...x, fields, issues, totalKg } : x)),
    inbound: state.inbound.map((i) => {
      if (i.id !== d.inboundId) return i;
      if (i.state === "exception" && !blocked && !i.matchJobId) return { ...i, state: "draft" };
      if (i.state === "draft" && blocked) return { ...i, state: "exception" };
      return i;
    }),
  });
}

/** "400 kg per pallet" or "2,400 kg" or "2.4 t". Per-pallet weights are multiplied out. */
export function parseWeight(text: string, pallets: number): number | null {
  const t = text.toLowerCase().replace(/,/g, "");
  const unit = (u?: string) => (u && u.startsWith("t") ? 1000 : 1);
  // A stated total wins: "3 × 400 kg = 1,200 kg".
  const total = t.match(/=\s*(\d+(?:\.\d+)?)\s*(t|tonne|tonnes|kg)\b/);
  if (total) return Math.round(parseFloat(total[1]) * unit(total[2]));
  // "6 x 750 kg" or "6 × 750kg": pallets times weight each.
  const times = t.match(/(\d+)\s*(?:x|×|\*)\s*(\d+(?:\.\d+)?)\s*(t|tonne|tonnes|kg)?/);
  if (times) return Math.round(parseFloat(times[1]) * parseFloat(times[2]) * unit(times[3]));
  const m = t.match(/(\d+(?:\.\d+)?)\s*(t|tonne|tonnes|kg)?/);
  if (!m) return null;
  let n = parseFloat(m[1]);
  if (m[2] && m[2].startsWith("t")) n *= 1000;
  if (/per pallet|each|\/pallet|a pallet/.test(t)) n *= Math.max(1, pallets);
  return Math.round(n);
}

/** Simulated: prepare (not send) a request for the missing value. */
export function askCustomer(inboundId: string, what: string) {
  const ib = state.inbound.find((i) => i.id === inboundId);
  if (!ib) return;
  const c = customerOf(ib.customerId);
  commit(withEvents({
    inbound: state.inbound.map((i) => (i.id === inboundId ? { ...i, asked: { at: isoNow(), what }, state: "exception" } : i)),
  }, [event({ sys: "email", actor: "Job Intake Agent", kind: "agent", division: "transport", simulated: true,
    text: "Prepared a reply to " + c.contact.name + " asking for the " + what + ". Simulated, not sent", ref: { page: "Transport", id: inboundId, label: ib.id } })]));
}

export interface ApproveResult { jobId: string; eurekaId: string; steps: { text: string; sys: string }[] }

/** Approve a draft: create the transport record, simulate the Eureka submission, record the
    external id, attach the customer documents, queue it for dispatch and log it. */
export function approveDraft(draftId: string): ApproveResult | null {
  const d = state.drafts.find((x) => x.id === draftId);
  if (!d || d.status !== "review" || d.issues.some((i) => i.blocking)) return null;
  const ib = state.inbound.find((i) => i.id === d.inboundId)!;
  const x = ib.extraction!;
  const c = customerOf(d.customerId);
  const val = (k: FieldKey) => d.fields.find((f) => f.key === k)?.value || "";
  const { id, eurekaId } = nextIds();
  const now = isoNow();
  const docket = ib.attachments.find((a) => a.kind === "docket");
  const pallets = Number(val("pallets")) || x.pallets;
  // What the person approved is what Eureka gets: edited addresses and dates are read back.
  // Anything that can't be read keeps the extracted value, and the history says so.
  const col = readPlace(val("collection"), x.collection);
  const del = readPlace(val("delivery"), x.delivery);
  const when = readDate(val("date"), x.date, x.window);
  const kept = [!col.read && "collection address", !del.read && "delivery address", !when.read && "requested date"].filter(Boolean);
  const free = (k: FieldKey, orig?: string) => { const v = val(k).trim(); return !v || v === "None" ? orig : v; };
  const job: Job = {
    id, eurekaId, customerId: c.id, ref: val("ref") || x.ref, source: "email", receivedAt: ib.receivedAt,
    collection: col.place, delivery: del.place, region: x.region, date: when.date, window: when.window,
    pallets, dims: x.dims, heightMm: x.heightMm ?? null, weightKg: d.totalKg, extras: free("extras", x.extras), instructions: free("instructions", x.instructions),
    docs: c.docket.required
      ? { required: true, copies: c.docket.copies, original: !!docket, customerCopy: false, returnCopy: false, print: "none", file: docket?.name }
      : { required: false, copies: 0, original: false, customerCopy: false, returnCopy: false, print: "none" },
    status: "booked", pod: "na", irregular: c.pricing.kind === "quote", exceptions: [], rich: true, inboundId: ib.id,
    history: [
      { at: ib.receivedAt, text: "Email received from " + c.contact.name, sys: "email" },
      { at: d.createdAt, text: "Read by the Job Intake Agent and drafted for review", sys: "pulse", by: "Job Intake Agent" },
      { at: now, text: "Approved by " + ME, sys: "pulse", by: ME },
      ...(kept.length ? [{ at: now, text: "Kept the email's " + kept.join(" and ") + ": the edited text could not be read", sys: "pulse" as const }] : []),
      { at: now, text: "Submitted to Eureka as " + eurekaId + " (simulated)", sys: "eureka" },
      ...(docket ? [{ at: now, text: "Customer docket attached: " + docket.name, sys: "pulse" as const, by: "Docket Agent" }] : []),
      { at: now, text: "Added to tomorrow's dispatch queue, not yet on a run", sys: "pulse" },
    ],
  };
  const steps = [
    { text: "Transport record " + id + " created", sys: "pulse" },
    { text: "Submitted to Eureka (simulated)", sys: "eureka" },
    { text: "Eureka job number " + eurekaId + " recorded", sys: "eureka" },
    { text: docket ? docket.name + " attached" : "No customer documents to attach", sys: "pulse" },
    { text: "Added to dispatch preparation for " + (job.date === day(1) ? "tomorrow" : job.date), sys: "pulse" },
  ];
  commit(withEvents({
    jobs: [job, ...state.jobs],
    drafts: state.drafts.map((q) => (q.id === draftId ? { ...q, status: "approved", jobId: id } : q)),
    inbound: state.inbound.map((i) => (i.id === ib.id ? { ...i, state: "booked", jobId: id } : i)),
  }, [
    event({ sys: "pulse", actor: "Docket Agent", kind: "agent", division: "transport", text: c.docket.required ? c.short + " needs " + c.docket.copies + " docket copies for " + job.ref + ". Ready to prepare with its run's pack" : "No customer docket needed for " + job.ref, ref: { page: "Dispatch", id, label: job.ref } }),
    event({ sys: "eureka", actor: "Eureka", kind: "system", division: "transport", simulated: true, text: "Job " + eurekaId + " created for " + c.short + " " + job.ref + " (simulated submission)", ref: { page: "Transport", id, label: eurekaId } }),
    event({ sys: "pulse", actor: ME, kind: "person", division: "transport", text: "Approved " + job.ref + " for " + c.short + ": " + pallets + " pallets, " + (d.totalKg || 0).toLocaleString("en-IE") + " kg, " + job.collection.town + " to " + job.delivery.town, ref: { page: "Transport", id, label: id } }),
  ]));
  return { jobId: id, eurekaId, steps };
}

export function rejectDraft(draftId: string) {
  const d = state.drafts.find((x) => x.id === draftId);
  if (!d) return;
  commit({ ...state, drafts: state.drafts.map((q) => (q.id === draftId ? { ...q, status: "rejected" } : q)),
    inbound: state.inbound.map((i) => (i.id === d.inboundId ? { ...i, state: "done" } : i)) });
}

/** An emailed docket for a job that already exists (API or portal): attach it, never create a job. */
export function attachToExisting(inboundId: string): boolean {
  const ib = state.inbound.find((i) => i.id === inboundId);
  const jobId = ib?.matchJobId;
  const job = jobId ? jobById(jobId) : undefined;
  if (!ib || !job) return false;
  const docket = ib.attachments.find((a) => a.kind === "docket");
  const now = isoNow();
  commit(withEvents({
    jobs: patchJob(state.jobs, job.id, (j) => ({
      ...j,
      docs: { ...j.docs, required: true, copies: j.docs.copies || 2, original: true, file: docket?.name },
      exceptions: j.exceptions.filter((e) => !/docket not received/i.test(e)),
      history: [...j.history, { at: now, text: "Customer docket matched from email and attached: " + (docket?.name || ""), sys: "pulse", by: "Docket Agent" }],
    })),
    inbound: state.inbound.map((i) => (i.id === inboundId ? { ...i, state: "matched", jobId: job.id, read: true } : i)),
    // The draft is settled: the docket went to the existing job, so nothing is left to review.
    drafts: state.drafts.map((d) => (d.inboundId === inboundId && d.status === "review" ? { ...d, status: "rejected" } : d)),
  }, [event({ sys: "pulse", actor: "Docket Agent", kind: "agent", division: "transport",
    text: "Matched " + job.ref + "'s docket to existing job " + job.id + " (" + (job.source === "api" ? "created by API" : job.source) + "). Attached, no duplicate created",
    ref: { page: "Dispatch", id: job.id, label: job.ref } })]));
  return true;
}

/** A resend of a job that is already booked: file it against the job. */
export function closeDuplicate(inboundId: string) {
  const ib = state.inbound.find((i) => i.id === inboundId);
  if (!ib) return;
  const job = ib.matchJobId ? jobById(ib.matchJobId) : undefined;
  commit(withEvents({
    inbound: state.inbound.map((i) => (i.id === inboundId ? { ...i, state: "duplicate", jobId: job?.id, read: true } : i)),
    drafts: state.drafts.map((d) => (d.inboundId === inboundId ? { ...d, status: "rejected" } : d)),
    jobs: job ? patchJob(state.jobs, job.id, (j) => ({ ...j, history: [...j.history, { at: isoNow(), text: "Customer resent this booking by email. Filed against the job, no duplicate", sys: "pulse", by: "Job Intake Agent" }] })) : state.jobs,
  }, [event({ sys: "pulse", actor: "Job Intake Agent", kind: "agent", division: "transport",
    text: "Filed " + ib.subject + " against " + (job?.id || "the existing job") + ". Duplicate prevented", ref: { page: "Transport", id: inboundId, label: ib.id } })]));
}

export function markRead(inboundId: string) {
  if (state.inbound.find((i) => i.id === inboundId)?.read) return;
  commit({ ...state, inbound: state.inbound.map((i) => (i.id === inboundId ? { ...i, read: true } : i)) });
}

/* ── dispatch ───────────────────────────────────────────────────────── */

/** Put a job on a run (Thomas or Dermot decides; suggestions only suggest). */
export function assignJob(jobId: string, routeId: string | null) {
  const job = jobById(jobId);
  const route = routeId ? state.routes.find((r) => r.id === routeId) : null;
  if (!job) return;
  const stops = route ? state.jobs.filter((j) => j.routeId === route.id).length : 0;
  commit(withEvents({
    jobs: patchJob(state.jobs, jobId, (j) => ({
      ...j, routeId: route?.id, stop: route ? stops + 1 : undefined, status: route ? "planned" : "booked",
      // A new stop changes the run's pack: copies need preparing again.
      docs: j.docs.required ? { ...j.docs, print: route && route.pack !== "none" ? j.docs.print : j.docs.print } : j.docs,
      history: [...j.history, { at: isoNow(), text: route ? "Assigned to " + route.code + " " + route.name : "Taken off its run", sys: "pulse", by: ME }],
    })),
    routes: route && route.pack !== "none" && job.docs.required ? state.routes.map((r) => (r.id === route.id ? { ...r, pack: "prepared" as PrintState } : r)) : state.routes,
  }, [event({ sys: "pulse", actor: ME, kind: "person", division: "transport",
    text: route ? job.ref + " assigned to " + route.code + " " + route.name + " (Eureka plan update simulated)" : job.ref + " taken off its run",
    ref: { page: "Dispatch", id: jobId, label: job.ref } })]));
}

export function assignDriver(routeId: string, driverId: string) {
  const r = state.routes.find((x) => x.id === routeId);
  const d = state.drivers.find((x) => x.id === driverId);
  if (!r || !d) return;
  commit(withEvents({ routes: state.routes.map((x) => (x.id === routeId ? { ...x, driverId } : x)) },
    [event({ sys: "pulse", actor: ME, kind: "person", division: "transport", text: d.name + " on " + r.code + " " + r.name + " tomorrow", ref: { page: "Dispatch", id: routeId, label: r.code } })]));
}

/** Prepare a run's dispatch pack: the manifest plus every customer docket copy it needs. */
export function preparePack(routeId: string) {
  const r = state.routes.find((x) => x.id === routeId);
  if (!r) return;
  const jobs = state.jobs.filter((j) => j.routeId === routeId);
  const dockets = jobs.filter((j) => j.docs.required && j.docs.original);
  const copies = dockets.reduce((t, j) => t + j.docs.copies, 0);
  commit(withEvents({
    routes: state.routes.map((x) => (x.id === routeId ? { ...x, pack: "prepared", packAt: isoNow() } : x)),
    jobs: state.jobs.map((j) => (j.routeId === routeId && j.docs.required && j.docs.original
      ? { ...j, docs: { ...j.docs, customerCopy: true, returnCopy: true, print: j.docs.print === "printed" ? "printed" : "prepared" } } : j)),
  }, [event({ sys: "pulse", actor: "Docket Agent", kind: "agent", division: "transport",
    text: "Dispatch pack prepared for " + r.code + ": manifest, " + jobs.length + " stops, " + copies + " customer docket copies", ref: { page: "Dispatch", id: routeId, label: r.code } })]));
}

/** The browser print dialog was opened for this pack. Pulse cannot know if the printer finished. */
export function requestPrint(routeId: string) {
  const r = state.routes.find((x) => x.id === routeId);
  if (!r) return;
  commit(withEvents({
    routes: state.routes.map((x) => (x.id === routeId ? { ...x, pack: "requested", packAt: isoNow() } : x)),
    jobs: state.jobs.map((j) => (j.routeId === routeId && j.docs.required && j.docs.customerCopy ? { ...j, docs: { ...j.docs, print: "requested" } } : j)),
  }, [event({ sys: "print", actor: ME, kind: "person", division: "transport", text: "Print requested for " + r.code + " dispatch pack. Waiting for someone to confirm it printed", ref: { page: "Dispatch", id: routeId, label: r.code } })]));
}

/** A person confirms the paper came out of the printer. */
export function confirmPrinted(routeId: string) {
  const r = state.routes.find((x) => x.id === routeId);
  if (!r) return;
  commit(withEvents({
    routes: state.routes.map((x) => (x.id === routeId ? { ...x, pack: "printed", packAt: isoNow() } : x)),
    jobs: state.jobs.map((j) => (j.routeId === routeId && j.docs.required && j.docs.customerCopy ? { ...j, docs: { ...j.docs, print: "printed" } } : j)),
  }, [event({ sys: "print", actor: ME, kind: "person", division: "transport", text: r.code + " dispatch pack confirmed printed", ref: { page: "Dispatch", id: routeId, label: r.code } })]));
}

export function releaseRoute(routeId: string) {
  const r = state.routes.find((x) => x.id === routeId);
  if (!r) return;
  commit(withEvents({ routes: state.routes.map((x) => (x.id === routeId ? { ...x, released: true } : x)) },
    [event({ sys: "eureka", actor: ME, kind: "person", division: "transport", simulated: true, text: r.code + " released for dispatch (Eureka update simulated)", ref: { page: "Dispatch", id: routeId, label: r.code } })]));
}

/* ── pricing ────────────────────────────────────────────────────────── */

/** Save an approved price. Only call with an unambiguous job and amount. */
export function priceJob(jobId: string, amount: number, method: PriceMethod, note?: string): boolean {
  const job = jobById(jobId);
  if (!job || !(amount > 0) || !isFinite(amount)) return false;
  const now = isoNow();
  const c = customerOf(job.customerId);
  commit(withEvents({
    jobs: patchJob(state.jobs, jobId, (j) => ({
      ...j, price: { amount, method, by: ME, at: now, note },
      history: [...j.history, { at: now, text: "Priced at €" + amount.toLocaleString("en-IE") + " by " + ME + " (" + method + ")", sys: "pulse", by: ME },
        { at: now, text: "Price written to Eureka (simulated)", sys: "eureka" }],
    })),
  }, [event({ sys: "eureka", actor: method === "voice" ? "Pricing Agent" : ME, kind: method === "voice" ? "agent" : "person", division: "finance", simulated: true,
    text: c.short + " " + job.ref + " priced at €" + amount.toLocaleString("en-IE") + (method === "voice" ? " by voice, confirmed by " + ME : "") + ". Eureka update simulated",
    ref: { page: "Pricing", id: jobId, label: job.ref } })]));
  return true;
}

/** Approve a batch of agreed-rate jobs for one customer. Amounts come from the rate card. */
export function priceBatch(items: { jobId: string; amount: number }[], customerId: string) {
  if (!items.length) return;
  const now = isoNow();
  const map = new Map(items.map((i) => [i.jobId, i.amount]));
  const c = customerOf(customerId);
  const total = items.reduce((t, i) => t + i.amount, 0);
  commit(withEvents({
    jobs: state.jobs.map((j) => (map.has(j.id) ? { ...j, price: { amount: map.get(j.id)!, method: "batch", by: ME, at: now, note: "Agreed rate" },
      history: [...j.history, { at: now, text: "Agreed rate approved in batch by " + ME, sys: "pulse", by: ME }] } : j)),
  }, [event({ sys: "eureka", actor: ME, kind: "person", division: "finance", simulated: true,
    text: items.length + " " + c.short + " jobs approved at agreed rates, €" + total.toLocaleString("en-IE") + ". Eureka update simulated",
    ref: { page: "Pricing", id: customerId, label: c.short } })]));
}

export function unpriceJob(jobId: string) {
  // The audit trail keeps the price that was set and records that it was taken back.
  const now = isoNow();
  commit({ ...state, jobs: patchJob(state.jobs, jobId, (j) => (j.price ? { ...j, price: undefined,
    history: [...j.history, { at: now, text: "Price of €" + j.price.amount.toLocaleString("en-IE") + " undone by " + ME + ", back in the pricing queue", sys: "pulse", by: ME }] } : j)) });
}

/* ── proof of delivery ──────────────────────────────────────────────── */

/** Simulated scan of a returned paper docket: Pulse reads it and matches it to the job. */
export function scanPod(podId: string, file?: string) {
  const p = state.pods.find((x) => x.id === podId);
  if (!p) return;
  const job = jobById(p.jobId)!;
  const now = isoNow();
  commit(withEvents({
    pods: state.pods.map((x) => (x.id === podId ? { ...x, stage: "scanned", scan: file || "Scan_" + job.ref + ".pdf", pages: 1, scannedAt: now, scannedBy: ME,
      read: { recipient: job.recipient || "Signed", signedAt: job.deliveredAt || now, ref: job.ref, pallets: job.pallets, condition: "Received in good order", conf: "high" } } : x)),
    jobs: patchJob(state.jobs, job.id, (j) => ({ ...j, pod: "received" })),
  }, [event({ sys: "pulse", actor: "POD Agent", kind: "agent", division: "transport", text: "Signed docket for " + job.ref + " scanned, read and matched to " + job.id, ref: { page: "POD", id: podId, label: job.ref } })]));
}

/** After a person has checked what was read, the signed POD goes on the job. */
export function attachPod(podId: string) {
  const p = state.pods.find((x) => x.id === podId);
  if (!p) return;
  const job = jobById(p.jobId)!;
  const now = isoNow();
  commit(withEvents({
    pods: state.pods.map((x) => (x.id === podId ? { ...x, stage: "attached", attachedAt: now, exception: undefined } : x)),
    jobs: patchJob(state.jobs, job.id, (j) => ({ ...j, pod: "attached", history: [...j.history, { at: now, text: "Signed POD attached after review", sys: "pulse", by: ME }] })),
  }, [event({ sys: "pulse", actor: ME, kind: "person", division: "transport", text: "Signed POD attached to " + job.ref + " (" + customerOf(job.customerId).short + ")", ref: { page: "POD", id: podId, label: job.ref } })]));
}

export function flagPod(podId: string, reason: string) {
  const p = state.pods.find((x) => x.id === podId);
  if (!p) return;
  const job = jobById(p.jobId)!;
  commit(withEvents({
    pods: state.pods.map((x) => (x.id === podId ? { ...x, stage: "exception", exception: reason } : x)),
    jobs: patchJob(state.jobs, job.id, (j) => ({ ...j, pod: "exception" })),
  }, [event({ sys: "pulse", actor: ME, kind: "person", division: "transport", text: "POD for " + job.ref + " flagged: " + reason, ref: { page: "POD", id: podId, label: job.ref } })]));
}

/** Prepare (never send) the reply to the customer with the signed POD. */
export function preparePodReply(podId: string) {
  const p = state.pods.find((x) => x.id === podId);
  if (!p) return;
  const job = jobById(p.jobId)!;
  const c = customerOf(job.customerId);
  commit(withEvents({
    pods: state.pods.map((x) => (x.id === podId ? { ...x, reply: { at: isoNow(), to: c.contact.email } } : x)),
  }, [event({ sys: "email", actor: "POD Agent", kind: "agent", division: "transport", simulated: true,
    text: "Reply to " + c.contact.name + " prepared with the signed POD for " + job.ref + ". Simulated, not sent", ref: { page: "POD", id: podId, label: job.ref } })]));
}

/* ── finance ────────────────────────────────────────────────────────── */

/** Simulated Sage posting of jobs that are priced and have their POD. */
export function postToSage(jobIds: string[]) {
  if (!jobIds.length) return;
  const id = "SG-" + (2400 + state.sageBatches.length);
  const now = isoNow();
  const set = new Set(jobIds);
  const value = state.jobs.filter((j) => set.has(j.id)).reduce((t, j) => t + (j.price?.amount || 0), 0);
  commit(withEvents({
    jobs: state.jobs.map((j) => (set.has(j.id) ? { ...j, invoiced: { at: now, batch: id } } : j)),
    sageBatches: [{ id, at: now, jobs: jobIds.length, value }, ...state.sageBatches],
  }, [event({ sys: "sage", actor: ME, kind: "person", division: "finance", simulated: true,
    text: jobIds.length + " jobs, €" + value.toLocaleString("en-IE") + ", sent to Sage as batch " + id + ". Simulated, no real posting", ref: { page: "Finance", id, label: id } })]));
}

/* ── warehouse ──────────────────────────────────────────────────────── */

export function assignWhException(id: string, assignee: string, note?: string) {
  const x = state.whExceptions.find((e) => e.id === id);
  if (!x) return;
  commit(withEvents({ whExceptions: state.whExceptions.map((e) => (e.id === id ? { ...e, assignee, note, state: "assigned" } : e)) },
    [event({ sys: x.system, actor: ME, kind: "person", division: "warehouse", text: x.title + ": assigned to " + assignee, ref: { page: "Warehousing", id, label: id } })]));
}

export function resolveWhException(id: string, note: string) {
  const x = state.whExceptions.find((e) => e.id === id);
  if (!x) return;
  commit(withEvents({ whExceptions: state.whExceptions.map((e) => (e.id === id ? { ...e, state: "resolved", note } : e)) },
    [event({ sys: x.system, actor: ME, kind: "person", division: "warehouse", text: x.title + ": resolved. " + note, ref: { page: "Warehousing", id, label: id } })]));
}

/* ── document storage ───────────────────────────────────────────────── */

export function assignRequest(id: string, assignee: string, run?: string) {
  const r = state.requests.find((x) => x.id === id);
  if (!r) return;
  const c = customerOf(r.customerId);
  commit(withEvents({ requests: state.requests.map((x) => (x.id === id ? { ...x, assignee, run, state: "assigned" } : x)) },
    [event({ sys: "totalrecall", actor: ME, kind: "person", division: "storage", text: r.id + " (" + c.short + ", " + r.boxes + " box" + (r.boxes === 1 ? "" : "es") + ") assigned to " + assignee + (run ? " on " + run : "") + ". Total Recall update simulated", ref: { page: "Storage", id, label: r.id } })]));
}

const NEXT_STATUS: Record<string, { status: "retrieved" | "dispatched" | "returned" | "stored"; event: string }> = {
  requested: { status: "retrieved", event: "Retrieved from the shelf, seal checked" },
  retrieved: { status: "dispatched", event: "Dispatched to the customer" },
  dispatched: { status: "returned", event: "Returned by the customer, seal checked" },
  returned: { status: "stored", event: "Put back to its location" },
};

/** Move a box one step along its custody chain. */
export function advanceBox(boxId: string) {
  const b = state.boxes.find((x) => x.id === boxId);
  if (!b) return;
  const step = NEXT_STATUS[b.status];
  if (!step) return;
  const loc = b.location.store + " · " + b.location.aisle + " · " + b.location.bay + " · " + b.location.level;
  const req = state.requests.find((r) => r.boxIds.includes(boxId) && r.state !== "done");
  const who = req?.assignee || ME;
  const custody = { at: isoNow(), event: step.event, by: who, where: step.status === "retrieved" ? loc : step.status === "dispatched" ? (req?.run || "Records van") : step.status === "stored" ? loc : "Records intake" };
  const boxes = state.boxes.map((x) => (x.id === boxId ? { ...x, status: step.status, custody: [...x.custody, custody] } : x));
  const requests = state.requests.map((r) => {
    if (r.id !== req?.id) return r;
    const all = r.boxIds.every((id) => { const bx = boxes.find((q) => q.id === id)!; return bx.status === "dispatched" || bx.status === "returned" || bx.status === "stored"; });
    return { ...r, state: all && r.kind === "retrieval" ? ("done" as const) : ("in-progress" as const) };
  });
  commit(withEvents({ boxes, requests },
    [event({ sys: "totalrecall", actor: who, kind: "person", division: "storage", text: boxId + ": " + step.event.toLowerCase() + ". Total Recall update simulated", ref: { page: "Storage", id: boxId, label: boxId } })]));
}

/* ── misc ───────────────────────────────────────────────────────────── */

/** A free-form event, for pages that need to log something specific. */
export function logEvent(e: Omit<OpsEvent, "id" | "at">) {
  commit(withEvents({}, [event(e)]));
}

/** For tests and the demo reset. */
export function resetOps() {
  commit(seed());
}

export { ymdOf };
