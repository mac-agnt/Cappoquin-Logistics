/* Grounded answers for Helios on Home and in the dock. Every answer is read from the shared
   ops store at the moment it is asked, names real (mock) records and carries actions that
   open them. When a question is not about Cappoquin's operations this returns null and the
   template's own answers take over. */

import { derive, suggest, searchJobs, customerName } from "./derive";
import { getOps, openOps, openPage } from "./store";
import { fmtDay, fmtLong, fmtStamp, fmtTime, euro, num, kg } from "./time";
import type { Job, OpsState } from "./types";

export type OpsAction = [label: string, primary: 0 | 1, run: () => void];

export interface OpsAnswer {
  tool: string;
  effect: "read" | "write";
  text: string;
  cols?: string[];
  rows?: string[][];
  actions?: OpsAction[];
}

const REF = /\b([A-Z]{2}-\d{3,6}|PJ-\d{5,6}|E\d{6}|BX-\d{4,6}|RQ-\d{3,5}|WX-\d{3}|GI-\d{4}|GO-\d{4})\b/i;

const plural = (n: number, one: string, many = one + "s") => num(n) + " " + (n === 1 ? one : many);

export function answerOps(q: string): OpsAnswer | null {
  const s = getOps();
  const t = q.toLowerCase();
  const ref = q.match(REF)?.[1]?.toUpperCase();
  const has = (...w: (string | RegExp)[]) => w.some((x) => (typeof x === "string" ? t.includes(x) : x.test(t)));

  if (ref && /^BX-/.test(ref)) return boxAnswer(s, ref);
  if (ref && /^RQ-/.test(ref)) return requestAnswer(s, ref);
  if (ref && has("pod", "proof", "signed", "signature", "docket")) return podAnswer(s, ref);
  if (has("warehouse", "navitas", "goods in", "goods out", "picking") && has("storage", "document", "box", "retriev", "total recall")) return whStorageAnswer(s);
  if (has("warehouse", "navitas", "goods in", "goods out", "picking", "stock", "pallet space", "temperature", "chilled")) return warehouseAnswer(s);
  if (has("document storage", "storage update", "box", "retriev", "archive box", "total recall", "records store")) return storageAnswer(s);
  if (has("holding up", "hold up", "dispatch", "tomorrow's run", "tomorrows run", "not ready", "ready for dispatch", "route", "runs")) return dispatchAnswer(s);
  if (has("pricing", "price", "unpriced", "need a price", "needs a price")) return pricingAnswer(s);
  if (has("missing pod", "missing proof", "awaiting pod", /\bpods?\b/, "proof of delivery")) return podGapsAnswer(s);
  if (has("invoice", "billing", "sage", "leak", "finance", "revenue")) return financeAnswer(s);
  if (has("intake", "email", "inbox", "new jobs", "jobs came in", "received")) return intakeAnswer(s);
  if (ref) return jobAnswer(s, ref);
  const cust = s.customers.find((c) => t.includes(c.short.toLowerCase().split(" ")[0]) && c.short.length > 3);
  if (cust && has("customer", "account", "how", "what", "update", cust.short.toLowerCase())) return customerAnswer(s, cust.id);
  if (has("today", "happening", "across", "business", "overview", "summary", "morning", "update", "attention", "need me", "needs me")) return dayAnswer(s);
  return null;
}

/* ── answers ────────────────────────────────────────────────────────── */

function dayAnswer(s: OpsState): OpsAnswer {
  const d = derive(s);
  const tr = d.transport;
  const blockers = [...tr.reasonCounts.entries()].sort((a, b) => b[1] - a[1]);
  return {
    tool: "pulse_ops_overview", effect: "read",
    text: "Three things need you today: " + plural(d.pricing.unpriced.length, "delivered job") + " to price, " +
      plural(tr.notReady.length, "job") + " for tomorrow not yet ready for dispatch, and an urgent box retrieval for " + customerName(s, "keanedalton") + " by " + fmtTime(s.requests.find((r) => r.id === "RQ-2291")?.dueBy || new Date().toISOString()) + ". " +
      "Transport has " + num(d.dayRun) + " jobs in today's run: " + num(tr.deliveredToday.length) + " delivered, " + num(tr.outToday.length) + " still out and " + num(tr.tomorrowJobs.length) + " booked for tomorrow. " +
      "The warehouse is at " + Math.round((d.warehouse.used / d.warehouse.capacity) * 100) + "% with " + plural(d.warehouse.open.length, "open exception") + ", and document storage has " + plural(d.storage.openRequests.length, "open request") + ".",
    cols: ["Division", "Today", "Needs a look"],
    rows: [
      ["Transport", num(tr.deliveredToday.length) + " delivered, " + num(tr.tomorrowJobs.length) + " for tomorrow", blockers[0] ? num(blockers[0][1]) + " · " + blockers[0][0].toLowerCase() : "Nothing"],
      ["Pricing", num(d.pricing.unpriced.length) + " awaiting a price", num(d.pricing.queue.length) + " irregular, " + num(d.pricing.batchable.length) + " at agreed rates"],
      ["Proof of delivery", num(d.pod.awaiting.length) + " paper PODs out", num(d.pod.exceptions.length) + " exceptions"],
      ["Warehousing", num(d.warehouse.goodsIn.length) + " in, " + num(d.warehouse.goodsOut.length) + " out", num(d.warehouse.open.length) + " exceptions"],
      ["Document storage", num(d.storage.openRequests.length) + " open requests", num(d.storage.urgent.length) + " urgent"],
    ],
    actions: [
      ["Open the pricing queue", 1, () => openOps("Pricing", { pricingTab: "queue", pricingJob: d.pricing.queue[0]?.id || null })],
      ["Open tomorrow's dispatch", 0, () => openOps("Dispatch", { dispatchRoute: null })],
      ["Open RQ-2291", 0, () => openOps("Storage", { storageTab: "requests", requestId: "RQ-2291", boxId: "BX-10482" })],
    ],
  };
}

function dispatchAnswer(s: OpsState): OpsAnswer {
  const d = derive(s);
  const tr = d.transport;
  const reasons = [...tr.reasonCounts.entries()].sort((a, b) => b[1] - a[1]);
  const corran = tr.tomorrowJobs.find((j) => j.ref === "CR-77412");
  const corranBlocked = corran && !tr.ready.get(corran.id)!.ready;
  const unpacked = d.routes.tomorrow.filter((r) => r.route.pack !== "printed" && r.docketJobs > 0);
  return {
    tool: "pulse_dispatch_readiness", effect: "read",
    text: num(tr.readyJobs.length) + " of " + num(tr.tomorrowJobs.length) + " jobs for tomorrow are ready for dispatch. " +
      (reasons.length ? "The biggest hold-up is " + reasons[0][0].toLowerCase() + " (" + reasons[0][1] + "), " : "") +
      (unpacked.length ? plural(unpacked.length, "run") + " still need their docket packs printed, " : "") +
      num(tr.unallocated.length) + " jobs are not on a run yet" + (d.routes.noDriver.length ? " and " + d.routes.noDriver.map((r) => r.route.code).join(" and ") + " have no driver" : "") + ". " +
      (corranBlocked ? "Corrán's CR-77412 is planned on R02 but its docket has not been attached." : ""),
    cols: ["Hold-up", "Jobs"],
    rows: reasons.slice(0, 6).map(([r, n]) => [r, num(n)]),
    actions: [
      ["Open Dispatch", 1, () => openOps("Dispatch", { dispatchRoute: null })],
      ...(corranBlocked ? [["Open CR-77412", 0, () => openOps("Transport", { transportTab: "intake", inboundId: "IN-1047" })] as [string, 0, () => void]] : []),
      ...(unpacked[0] ? [["Prepare " + unpacked[0].route.code + "'s pack", 0, () => openOps("Dispatch", { dispatchRoute: unpacked[0].route.id })] as [string, 0, () => void]] : []),
    ],
  };
}

function pricingAnswer(s: OpsState): OpsAnswer {
  const d = derive(s);
  const p = d.pricing;
  const top = p.queue.slice(0, 5);
  return {
    tool: "pulse_pricing_queue", effect: "read",
    text: num(p.unpriced.length) + " delivered jobs are waiting for a price. " + num(p.queue.length) + " are irregular and need you, job by job; " +
      num(p.batchable.length) + " are regular loads at agreed rates you can approve in batches, the biggest being " + (p.batches[0] ? p.batches[0].customer.short + " with " + p.batches[0].jobs.length : "none") + ". " +
      (top[0] ? "First up is " + customerName(s, top[0].customerId) + " " + top[0].ref + ": " + describeLoad(top[0]) + ". Suggested prices are illustrative, from jobs you approved before." : ""),
    cols: ["Job", "Customer", "Delivered", "Suggested"],
    rows: top.map((j) => [j.ref, customerName(s, j.customerId), j.delivery.town + ", " + fmtDay(j.date), euro(suggest(j, s).amount)]),
    actions: [
      ["Start pricing", 1, () => openOps("Pricing", { pricingTab: "queue", pricingJob: top[0]?.id || null })],
      ["Review agreed-rate batches", 0, () => openOps("Pricing", { pricingTab: "batch" })],
    ],
  };
}

function podAnswer(s: OpsState, ref: string): OpsAnswer {
  const matches = searchJobs(s, ref).sort((a, b) => b.date.localeCompare(a.date));
  const j = matches[0];
  if (!j) {
    return { tool: "pulse_pod_search", effect: "read", text: "No job with reference " + ref + " in Eureka or the POD archive. Check the reference, or search by destination or date.",
      actions: [["Search proof of delivery", 1, () => openOps("POD", { podTab: "archive", podQuery: "" })]] };
  }
  const pod = s.pods.find((p) => p.jobId === j.id);
  const c = customerName(s, j.customerId);
  if (j.status !== "delivered") {
    return {
      tool: "pulse_pod_search", effect: "read",
      text: "There is no signed POD for " + ref + " yet: it has not been delivered. " + c + "'s " + ref + " is booked for " + fmtDay(j.date).toLowerCase() + " to " + j.delivery.name + ", " + j.delivery.town +
        (j.routeId ? " on " + (s.routes.find((r) => r.id === j.routeId)?.code || "a run") : ", not yet on a run") + ". The POD Agent will match the signed docket when the driver brings it back.",
      actions: [["Open the job in Dispatch", 1, () => openOps("Dispatch", { jobId: j.id })], ["Search older PODs", 0, () => openOps("POD", { podTab: "archive", podQuery: c })]],
    };
  }
  if (!pod || pod.stage !== "attached") {
    return {
      tool: "pulse_pod_search", effect: "read",
      text: c + "'s " + ref + " was delivered " + fmtDay(j.date).toLowerCase() + " to " + j.delivery.town + ", but the signed POD is " + (pod?.stage === "awaiting" ? "still with the driver" : pod?.stage === "exception" ? "flagged: " + (pod.exception || "needs a look") : "scanned and waiting for a check") + ".",
      actions: [["Open in Proof of Delivery", 1, () => openOps("POD", { podTab: pod?.stage === "exception" ? "exceptions" : pod?.stage === "scanned" ? "received" : "awaiting", podId: pod?.id || null, podQuery: ref })]],
    };
  }
  return {
    tool: "pulse_pod_search", effect: "read",
    text: "Found it. " + c + "'s " + ref + " was delivered on " + fmtLong(j.date) + " to " + j.delivery.name + ", " + j.delivery.town + ", and signed for by " + (pod.read?.recipient || j.recipient) + " at " + fmtTime(pod.read?.signedAt || j.deliveredAt || "") + ". " +
      "The signed " + (pod.kind === "paper" ? "customer docket was scanned " + (pod.scannedAt ? fmtStamp(pod.scannedAt) : "") : "electronic POD is on the Eureka record") + ".",
    cols: ["Detail", "Recorded"],
    rows: [["Recipient", pod.read?.recipient || j.recipient || ""], ["Delivered", fmtLong(j.date) + " " + fmtTime(j.deliveredAt || "")], ["Customer reference", j.ref], ["Pallets", String(pod.read?.pallets ?? j.pallets)], ["Condition", pod.read?.condition || ""]],
    actions: [
      ["Open the signed POD", 1, () => openOps("POD", { podTab: "archive", podId: pod.id, podQuery: ref })],
      ["Prepare a reply to " + c, 0, () => openOps("POD", { podTab: "archive", podId: pod.id, podQuery: ref })],
    ],
  };
}

function podGapsAnswer(s: OpsState): OpsAnswer {
  const d = derive(s);
  const by = new Map<string, number>();
  for (const p of d.pod.awaiting.concat(d.pod.exceptions)) {
    const j = s.jobs.find((x) => x.id === p.jobId)!;
    by.set(j.customerId, (by.get(j.customerId) || 0) + 1);
  }
  const rows = [...by.entries()].sort((a, b) => b[1] - a[1]).map(([cid, n]) => [customerName(s, cid), num(n)]);
  return {
    tool: "pulse_pod_gaps", effect: "read",
    text: num(d.pod.awaiting.length) + " signed paper PODs are not back yet, " + num(d.pod.awaitingOld.length) + " of them from before today, and " + plural(d.pod.exceptions.length, "POD") + " need a look. " +
      euro(d.finance.blockedValue) + " of priced work is held back from invoicing until its POD is attached.",
    cols: ["Customer", "Missing PODs"],
    rows: rows.slice(0, 6),
    actions: [["Open awaiting PODs", 1, () => openOps("POD", { podTab: "awaiting" })], ["Open exceptions", 0, () => openOps("POD", { podTab: "exceptions" })]],
  };
}

function warehouseLines(s: OpsState) {
  const d = derive(s);
  const w = d.warehouse;
  const inDone = w.goodsIn.filter((o) => o.status === "received").length;
  const outDone = w.goodsOut.filter((o) => o.status === "dispatched" || o.status === "loaded").length;
  const temp = w.open.find((e) => e.kind === "temperature");
  const short = w.open.find((e) => e.kind === "short");
  return { d, w, inDone, outDone, temp, short };
}

function warehouseAnswer(s: OpsState): OpsAnswer {
  const { w, inDone, outDone, temp, short } = warehouseLines(s);
  return {
    tool: "navitas_read (simulated)", effect: "read",
    text: inDone + " of " + w.goodsIn.length + " inbound deliveries are received and " + outDone + " of " + w.goodsOut.length + " outbound orders have gone or are loaded. " +
      "Picking is " + Math.round((w.pickedLines / Math.max(1, w.pickLines)) * 100) + "% through the open orders (" + w.pickedLines + " of " + w.pickLines + " lines). " +
      "Space is at " + Math.round((w.used / w.capacity) * 100) + "%: " + num(w.used) + " of " + num(w.capacity) + " pallet places. " +
      (temp ? "The one to look at is " + temp.title.toLowerCase() + ": readings are illustrative fixture data." : ""),
    cols: ["Exception", "Status"],
    rows: w.open.map((e) => [e.title, e.state === "assigned" ? "assigned" : "open"]),
    actions: [
      ...(temp ? [["Open " + temp.id + ", chilled bay", 1, () => openOps("Warehousing", { whTab: "exceptions", whFocus: temp.id })] as OpsAction] : []),
      ...(short ? [["Open the short delivery", 0, () => openOps("Warehousing", { whTab: "in", whFocus: short.orderId || short.id })] as OpsAction] : []),
      ["Open Warehousing", 0, () => openOps("Warehousing", { whTab: "overview" })],
    ],
  };
}

function storageAnswer(s: OpsState): OpsAnswer {
  const d = derive(s);
  const st = d.storage;
  const urgent = st.urgent[0];
  return {
    tool: "totalrecall_read (simulated)", effect: "read",
    text: num(st.openRequests.length) + " document storage requests are open: " + plural(st.retrievals.length, "retrieval") + " and " + plural(st.collections.length, "collection") + ". " +
      (urgent ? customerName(s, urgent.customerId) + " needs box " + urgent.boxIds[0] + " by " + fmtTime(urgent.dueBy) + (urgent.state === "open" ? " and nobody has it yet." : ", assigned to " + urgent.assignee + ".") + " " : "") +
      num(st.receivedToday) + " boxes came in this morning and were barcoded. " + num(st.boxesHeld) + " boxes held in total across " + st.customers.length + " customers in Total Recall.",
    cols: ["Request", "Customer", "Due", "Status"],
    rows: st.openRequests.map((r) => [r.id + " " + r.kind, customerName(s, r.customerId), fmtStamp(r.dueBy), r.state]),
    actions: [
      ...(urgent ? [["Open " + urgent.id + ", box " + urgent.boxIds[0], 1, () => openOps("Storage", { storageTab: "requests", requestId: urgent.id, boxId: urgent.boxIds[0] })] as OpsAction] : []),
      ["Open Document Storage", 0, () => openOps("Storage", { storageTab: "requests" })],
    ],
  };
}

function whStorageAnswer(s: OpsState): OpsAnswer {
  const { w, inDone, outDone, temp, short } = warehouseLines(s);
  const d = derive(s);
  const st = d.storage;
  const urgent = st.urgent[0];
  const pickingOrder = w.goodsOut.filter((o) => o.status === "picking").sort((a, b) => a.due.localeCompare(b.due))[0];
  return {
    tool: "navitas_read + totalrecall_read (simulated)", effect: "read",
    text: "Warehouse: " + inDone + " of " + w.goodsIn.length + " deliveries in, " + outDone + " of " + w.goodsOut.length + " orders out or loaded, picking " +
      Math.round((w.pickedLines / Math.max(1, w.pickLines)) * 100) + "% through, space at " + Math.round((w.used / w.capacity) * 100) + "%. " +
      (temp ? temp.title + ", and " : "") + (short ? short.title.toLowerCase() + ". " : "") +
      "Document storage: " + plural(st.openRequests.length, "open request") + ", " + num(st.receivedToday) + " boxes received this morning" +
      (urgent ? ", and " + customerName(s, urgent.customerId) + " needs " + urgent.boxIds[0] + " by " + fmtTime(urgent.dueBy) + "." : "."),
    cols: ["Outstanding", "Where", "Status"],
    rows: [
      ...(pickingOrder ? [[pickingOrder.ref + " picking", customerName(s, pickingOrder.customerId), pickingOrder.picked + " of " + pickingOrder.lines + " lines"]] : []),
      ...(short ? [[short.title, "Goods in", short.state]] : []),
      ...(temp ? [[temp.title, "Chilled store", temp.state]] : []),
      ...(urgent ? [[urgent.id + " retrieval " + urgent.boxIds[0], customerName(s, urgent.customerId), urgent.state]] : []),
    ],
    actions: [
      ...(pickingOrder ? [["Open " + pickingOrder.ref, 1, () => openOps("Warehousing", { whTab: "out", whFocus: pickingOrder.id })] as OpsAction] : []),
      ...(urgent ? [["Open " + urgent.boxIds[0] + " retrieval", 1, () => openOps("Storage", { storageTab: "requests", requestId: urgent.id, boxId: urgent.boxIds[0] })] as OpsAction] : []),
      ...(temp ? [["Open " + temp.id, 0, () => openOps("Warehousing", { whTab: "exceptions", whFocus: temp.id })] as OpsAction] : []),
    ],
  };
}

function financeAnswer(s: OpsState): OpsAnswer {
  const d = derive(s);
  const f = d.finance;
  return {
    tool: "pulse_billing_readiness", effect: "read",
    text: num(f.readyToInvoice.length) + " priced jobs worth " + euro(f.readyValue) + " have their POD and are ready to send to Sage. " +
      num(f.podBlocking.length) + " priced jobs (" + euro(f.blockedValue) + ") are waiting on a POD. " +
      num(d.pricing.unpriced.length) + " delivered jobs have no price yet, about " + euro(f.unpricedValue) + " at suggested and agreed rates; " + plural(f.unpricedOld.length, "has", "have") + " been waiting two days or more. These are job values from the records, not revenue or profit.",
    cols: ["Billing", "Jobs", "Value"],
    rows: [["Ready for Sage", num(f.readyToInvoice.length), euro(f.readyValue)], ["Waiting on a POD", num(f.podBlocking.length), euro(f.blockedValue)], ["No price yet (estimate)", num(d.pricing.unpriced.length), euro(f.unpricedValue)]],
    actions: [["Open Finance", 1, () => openOps("Finance", { financeTab: "readiness" })], ["See unpriced work", 0, () => openOps("Finance", { financeTab: "leakage" })]],
  };
}

function intakeAnswer(s: OpsState): OpsAnswer {
  const d = derive(s);
  const tr = d.transport;
  const newMail = tr.inboxNew;
  return {
    tool: "pulse_job_intake", effect: "read",
    text: plural(newMail.length, "customer email") + " waiting to be read, " + plural(tr.reviewQueue.length, "draft") + " ready for approval and " + plural(tr.intakeExceptions.length, "held email") + ". " +
      "API customers sent their orders straight to Eureka this morning; Pulse matches their dockets as they arrive by email.",
    cols: ["Email", "Customer", "Received"],
    rows: newMail.map((i) => [i.subject, customerName(s, i.customerId), fmtTime(i.receivedAt)]),
    actions: [["Open job intake", 1, () => openOps("Transport", { transportTab: "intake", inboundId: newMail[0]?.id || null })]],
  };
}

function jobAnswer(s: OpsState, ref: string): OpsAnswer | null {
  const j = searchJobs(s, ref)[0];
  if (!j) return null;
  const c = customerName(s, j.customerId);
  const r = j.routeId ? s.routes.find((x) => x.id === j.routeId) : undefined;
  return {
    tool: "eureka_read (simulated)", effect: "read",
    text: c + " " + j.ref + " (" + j.id + (j.eurekaId ? ", Eureka " + j.eurekaId : "") + "): " + describeLoad(j) + ", " + j.collection.town + " to " + j.delivery.name + ", " + j.delivery.town + ". " +
      (j.status === "delivered" ? "Delivered " + fmtDay(j.date).toLowerCase() + (j.price ? ", priced at " + euro(j.price.amount) + "." : ", not priced yet.") : "Booked for " + fmtDay(j.date).toLowerCase() + (r ? " on " + r.code + "." : ", not on a run yet.")),
    actions: [[j.status === "delivered" ? "Open in Pricing" : "Open in Dispatch", 1, () => (j.status === "delivered" ? openOps("Pricing", { pricingJob: j.id }) : openOps("Dispatch", { jobId: j.id }))]],
  };
}

function customerAnswer(s: OpsState, id: string): OpsAnswer {
  const c = s.customers.find((x) => x.id === id)!;
  const jobs = s.jobs.filter((j) => j.customerId === id);
  const tomorrow = derive(s).transport.tomorrowJobs.filter((j) => j.customerId === id);
  const unpriced = jobs.filter((j) => j.status === "delivered" && !j.price);
  const pods = jobs.filter((j) => j.pod === "awaiting" || j.pod === "exception");
  return {
    tool: "pulse_customer_read", effect: "read",
    text: c.name + ": " + plural(tomorrow.length, "job") + " for tomorrow, " + plural(unpriced.length, "delivered job") + " without a price and " + plural(pods.length, "POD") + " outstanding. " +
      (c.docket.required ? "They need " + c.docket.copies + " cop" + (c.docket.copies === 1 ? "y" : "ies") + " of their own docket on every load. " : "") +
      (c.api === "live" ? "Jobs arrive through their existing API." : "Jobs arrive by email."),
    actions: [["Open " + c.short, 1, () => openOps("Customers", { customerId: id })]],
  };
}

function boxAnswer(s: OpsState, id: string): OpsAnswer {
  const b = s.boxes.find((x) => x.id === id);
  if (!b) return { tool: "totalrecall_read (simulated)", effect: "read", text: "No box " + id + " in Total Recall." };
  const loc = [b.location.store, b.location.aisle, b.location.bay, b.location.level].join(", ");
  const req = s.requests.find((r) => r.boxIds.includes(id) && r.state !== "done");
  return {
    tool: "totalrecall_read (simulated)", effect: "read",
    text: id + " belongs to " + customerName(s, b.customerId) + " and is " + b.status + ". It lives at " + loc + ". Last custody event: " + b.custody[b.custody.length - 1].event.toLowerCase() + ", " + fmtStamp(b.custody[b.custody.length - 1].at) + "." +
      (req ? " Request " + req.id + " is " + req.state + (req.assignee ? " with " + req.assignee : "") + "." : ""),
    actions: [["Open " + id, 1, () => openOps("Storage", { storageTab: "boxes", boxId: id, requestId: req?.id || null })]],
  };
}

function requestAnswer(s: OpsState, id: string): OpsAnswer {
  const r = s.requests.find((x) => x.id === id);
  if (!r) return { tool: "totalrecall_read (simulated)", effect: "read", text: "No request " + id + "." };
  return {
    tool: "totalrecall_read (simulated)", effect: "read",
    text: id + " is a " + r.kind + " for " + customerName(s, r.customerId) + ", " + plural(r.boxes, "box", "boxes") + ", due " + fmtStamp(r.dueBy) + ". It is " + r.state + (r.assignee ? " with " + r.assignee : "") + ".",
    actions: [["Open " + id, 1, () => openOps("Storage", { storageTab: "requests", requestId: id, boxId: r.boxIds[0] || null })]],
  };
}

export function describeLoad(j: Job): string {
  return plural(j.pallets, "pallet") + (j.extras ? " plus " + j.extras.split(",")[0] : "") + (j.weightKg != null ? ", " + kg(j.weightKg) : ", weight not confirmed");
}

/** Short text for the Helios dock, which has no tables. */
export function answerOpsText(q: string): string | null {
  const a = answerOps(q);
  return a ? a.text : null;
}

export { openPage };
