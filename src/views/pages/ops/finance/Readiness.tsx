/* Billing readiness: every delivered job sits in exactly one place on its way to Sage.
   Awaiting pricing, then approved and priced (which splits into blocked by a missing POD and
   ready for invoicing). Counts and values come from derive(), so pricing a job in Pricing or
   attaching a POD moves these numbers straight away. The only estimate on the page is the
   awaiting-pricing one, and it is labelled as illustrative. */

import { useMemo, useState, type ReactNode } from "react";
import { Btn, Card, Check, Chip, Empty } from "../../../../components/ui";
import { getOps, openOps } from "../../../../ops/store";
import { derive, suggest } from "../../../../ops/derive";
import { euro, fmtStamp, kg, num } from "../../../../ops/time";
import type { Job, OpsState, Pod } from "../../../../ops/types";
import { SimNote } from "../kit";
import { CustomerFilter, Delivered, JobCell, METHOD, Note, POD_LINE, cols, plural, podAction, post, rowI, sum, useMore } from "./shared";

type Bucket = "pricing" | "priced" | "blocked" | "ready";

const stamp = (j: Job) => j.deliveredAt || j.date;

export function Readiness({ s }: { s: OpsState }) {
  const d = derive(s);
  const f = d.finance;
  const [open, setOpen] = useState<Bucket>("ready");
  const [cust, setCust] = useState("all");
  const [sel, setSel] = useState<Set<string>>(() => new Set());
  const podOf = useMemo(() => new Map(s.pods.map((p) => [p.id, p])), [s.pods]);
  const readyIds = useMemo(() => new Set(f.readyToInvoice.map((j) => j.id)), [f.readyToInvoice]);
  const selected = [...sel].filter((id) => readyIds.has(id));

  const podCounts = { awaiting: 0, scanned: 0, exception: 0 };
  for (const j of f.podBlocking) {
    const st = (j.podId && podOf.get(j.podId)?.stage) || "awaiting";
    if (st === "scanned") podCounts.scanned++;
    else if (st === "exception") podCounts.exception++;
    else podCounts.awaiting++;
  }

  const buckets: { id: Bucket; label: string; count: number; value: string; valueNote: string; note: string; tone?: "warn" | "ok" }[] = [
    {
      id: "pricing", label: "Awaiting pricing", count: d.pricing.unpriced.length, value: euro(f.unpricedValue), valueNote: "illustrative estimate, not approved",
      note: plural(d.pricing.queue.length, "job") + " priced by hand, " + num(d.pricing.batchable.length) + " at agreed rates", tone: "warn",
    },
    {
      id: "priced", label: "Approved and priced", count: f.priced.length, value: euro(sum(f.priced)), valueNote: "approved prices, not yet posted",
      note: num(f.podBlocking.length) + " blocked, " + num(f.readyToInvoice.length) + " ready",
    },
    {
      id: "blocked", label: "Blocked by missing POD", count: f.podBlocking.length, value: euro(f.blockedValue), valueNote: "approved prices held for a POD",
      note: num(podCounts.awaiting) + " not back, " + num(podCounts.scanned) + " to check, " + num(podCounts.exception) + " exceptions", tone: "warn",
    },
    {
      id: "ready", label: "Ready for invoicing", count: f.readyToInvoice.length, value: euro(f.readyValue), valueNote: "approved prices, POD attached",
      note: "Select jobs and post them to Sage", tone: "ok",
    },
  ];

  const pick = (b: Bucket) => {
    setOpen(b);
    setCust("all");
  };

  const toggle = (id: string, on: boolean) =>
    setSel((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const setMany = (ids: string[], on: boolean) =>
    setSel((prev) => {
      const next = new Set(prev);
      for (const id of ids) on ? next.add(id) : next.delete(id);
      return next;
    });
  const doPost = (ids: string[]) => {
    const n = post(ids);
    if (!n) return;
    setMany(ids, false);
    // A customer with nothing left to post goes back to the full list.
    if (cust !== "all" && !derive(getOps()).finance.priced.some((j) => j.customerId === cust)) setCust("all");
  };

  return (
    <>
      <Note>
        What is ready to bill, and what is holding the rest. Sage stays the accounts system: these are job records with their approved prices, not revenue or profit.
      </Note>
      <div className="fi-buckets" role="group" aria-label="Billing buckets">
        {buckets.map((b, i) => (
          <button key={b.id} type="button" className={"fi-bucket" + (open === b.id ? " is-on" : "") + (b.tone ? " is-" + b.tone : "")} aria-pressed={open === b.id} onClick={() => pick(b.id)} style={rowI(i)}>
            <span className="fi-bucket-label">{b.label}</span>
            <b className="fi-bucket-count">{num(b.count)}</b>
            <span className="fi-bucket-value">
              <b>{b.value}</b> {b.valueNote}
            </span>
            <small>{b.note}</small>
          </button>
        ))}
      </div>

      {open === "pricing" && <PricingTable s={s} cust={cust} setCust={setCust} />}
      {open === "priced" && (
        <PricedTable s={s} jobs={f.priced} podOf={podOf} readyIds={readyIds} sel={sel} toggle={toggle} setMany={setMany} cust={cust} setCust={setCust} selected={selected} doPost={doPost} />
      )}
      {open === "blocked" && <BlockedTable s={s} podOf={podOf} cust={cust} setCust={setCust} />}
      {open === "ready" && (
        <ReadyTable s={s} sel={sel} toggle={toggle} setMany={setMany} cust={cust} setCust={setCust} selected={selected} doPost={doPost} />
      )}
    </>
  );
}

/* ── awaiting pricing ───────────────────────────────────────────────── */

function PricingTable({ s, cust, setCust }: { s: OpsState; cust: string; setCust: (id: string) => void }) {
  const d = derive(s);
  const all = d.pricing.unpriced;
  const list = useMemo(() => all.filter((j) => cust === "all" || j.customerId === cust).slice().sort((a, b) => stamp(a).localeCompare(stamp(b))), [all, cust]);
  const total = cust === "all" ? d.finance.unpricedValue : list.reduce((t, j) => t + suggest(j, s).amount, 0);
  const more = useMore(25);
  return (
    <Card
      pad={false}
      className="fi-card"
      title="Awaiting pricing"
      meta={plural(list.length, "delivered job") + " without an approved price, oldest first"}
      actions={<CustomerFilter s={s} jobs={all} value={cust} onPick={setCust} />}
    >
      {list.length ? (
        <div className="ui-table fi-table fi-t-pricing" style={cols("minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.1fr) minmax(0,1fr) 116px 80px")}>
          <div className="ui-tr is-head">
            <span>Job</span>
            <span>Delivered</span>
            <span>Load</span>
            <span>Basis</span>
            <span className="is-num-head">Estimate</span>
            <span />
          </div>
          {more.cut(list).map((j, i) => {
            const sg = suggest(j, s);
            return (
              <div key={j.id} className="ui-tr" style={rowI(i)}>
                <JobCell s={s} job={j} />
                <Delivered job={j} ago />
                <div className="ui-td fi-two">
                  <span>{plural(j.pallets, "pallet")}, {j.weightKg == null ? "weight missing" : kg(j.weightKg)}</span>
                  <small title={j.extras}>{j.extras ? "Extra: " + j.extras : j.region}</small>
                </div>
                <div className="ui-td fi-two">
                  <span>{sg.basis === "rate" ? "Agreed rate" : sg.basis === "template" ? "Template" : "Priced by hand"}</span>
                  <small>{sg.basis === "comparables" ? "Comparables, illustrative" : "Not yet approved"}</small>
                </div>
                <div className="ui-td is-num fi-est">{euro(sg.amount)}</div>
                <div className="ui-td is-end">
                  <Btn size="sm" variant={j.irregular ? "primary" : "secondary"} onClick={() => openOps("Pricing", { pricingTab: j.irregular ? "queue" : "batch", pricingJob: j.id })}>
                    Price
                  </Btn>
                </div>
              </div>
            );
          })}
          {more.more(list.length)}
        </div>
      ) : (
        <Empty title="Nothing awaiting a price" sub="Every delivered job has an approved price." />
      )}
      <Foot>
        <span>
          Estimate for {plural(list.length, "job")}: <b>{euro(total)}</b>. Illustrative estimate, not approved: agreed rates where the customer has one, comparable jobs otherwise. Only a price saved in Pricing counts.
        </span>
      </Foot>
    </Card>
  );
}

/* ── approved and priced ────────────────────────────────────────────── */

interface SelProps {
  sel: Set<string>;
  toggle: (id: string, on: boolean) => void;
  setMany: (ids: string[], on: boolean) => void;
  selected: string[];
  doPost: (ids: string[]) => void;
  cust: string;
  setCust: (id: string) => void;
}

function PricedTable({ s, jobs, podOf, readyIds, sel, toggle, setMany, selected, doPost, cust, setCust }: SelProps & { s: OpsState; jobs: Job[]; podOf: Map<string, Pod>; readyIds: Set<string> }) {
  const list = useMemo(() => jobs.filter((j) => cust === "all" || j.customerId === cust).slice().sort((a, b) => stamp(a).localeCompare(stamp(b))), [jobs, cust]);
  const readyHere = list.filter((j) => readyIds.has(j.id)).map((j) => j.id);
  const more = useMore(25);
  return (
    <Card
      pad={false}
      className="fi-card"
      title="Approved and priced"
      meta={plural(list.length, "job") + " with an approved price, not yet posted to Sage: " + num(readyHere.length) + " ready, " + num(list.length - readyHere.length) + " blocked by a missing POD"}
      actions={<Toolbar s={s} jobs={jobs} cust={cust} setCust={setCust} selected={selected} doPost={doPost} setMany={setMany} />}
    >
      {list.length ? (
        <div className="ui-table fi-table fi-t-priced" style={cols("28px minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.1fr) minmax(0,1.1fr) 96px 112px")}>
          <div className="ui-tr is-head">
            <HeadCheck ids={readyHere} sel={sel} setMany={setMany} />
            <span>Job</span>
            <span>Delivered</span>
            <span>Priced</span>
            <span>POD</span>
            <span className="is-num-head">Approved</span>
            <span />
          </div>
          {more.cut(list).map((j, i) => {
            const ready = readyIds.has(j.id);
            const pod = j.podId ? podOf.get(j.podId) : undefined;
            const act = podAction(pod);
            return (
              <div key={j.id} className={"ui-tr" + (sel.has(j.id) ? " is-selected" : "")} style={rowI(i)}>
                <div className="ui-td">{ready ? <Check checked={sel.has(j.id)} onChange={(on) => toggle(j.id, on)} label={"Select " + j.ref} /> : null}</div>
                <JobCell s={s} job={j} />
                <Delivered job={j} />
                <PricedCell job={j} />
                <div className="ui-td">
                  <Chip tone={ready ? "ok" : pod?.stage === "exception" ? "bad" : pod?.stage === "scanned" ? "info" : "warn"} dot>
                    {POD_LINE[pod?.stage || "awaiting"]}
                  </Chip>
                </div>
                <div className="ui-td is-num">{euro(j.price?.amount || 0)}</div>
                <div className="ui-td is-end">
                  {ready ? (
                    <span className="fi-ok">Ready</span>
                  ) : (
                    <Btn size="sm" onClick={act.run}>
                      {act.label}
                    </Btn>
                  )}
                </div>
              </div>
            );
          })}
          {more.more(list.length)}
        </div>
      ) : (
        <Empty title="No priced jobs waiting" sub="Jobs priced in Pricing appear here until they are posted to Sage." />
      )}
      <Foot>
        <span>
          Approved value of these {plural(list.length, "job")}: <b>{euro(sum(list))}</b>
        </span>
        <SimNote>Posting to Sage is simulated in this demo. Pulse records the batch; no invoice is created in Sage.</SimNote>
      </Foot>
    </Card>
  );
}

/* ── blocked by a missing POD ───────────────────────────────────────── */

function BlockedTable({ s, podOf, cust, setCust }: { s: OpsState; podOf: Map<string, Pod>; cust: string; setCust: (id: string) => void }) {
  const f = derive(s).finance;
  const list = useMemo(() => f.podBlocking.filter((j) => cust === "all" || j.customerId === cust).slice().sort((a, b) => stamp(a).localeCompare(stamp(b))), [f.podBlocking, cust]);
  const more = useMore(25);
  return (
    <Card
      pad={false}
      className="fi-card"
      title="Blocked by missing POD"
      meta={plural(list.length, "priced job") + " that cannot be invoiced until the signed POD is attached, oldest first"}
      actions={<CustomerFilter s={s} jobs={f.podBlocking} value={cust} onPick={setCust} />}
    >
      {list.length ? (
        <div className="ui-table fi-table fi-t-blocked" style={cols("minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.8fr) 96px 120px")}>
          <div className="ui-tr is-head">
            <span>Job</span>
            <span>Delivered</span>
            <span>POD</span>
            <span className="is-num-head">Approved</span>
            <span />
          </div>
          {more.cut(list).map((j, i) => {
            const pod = j.podId ? podOf.get(j.podId) : undefined;
            const act = podAction(pod);
            const stage = pod?.stage || "awaiting";
            return (
              <div key={j.id} className="ui-tr" style={rowI(i)}>
                <JobCell s={s} job={j} />
                <Delivered job={j} ago />
                <div className="ui-td fi-two">
                  <span>
                    <Chip tone={stage === "exception" ? "bad" : stage === "scanned" ? "info" : "warn"} dot>
                      {POD_LINE[stage]}
                    </Chip>
                  </span>
                  <small title={pod?.exception}>{pod?.exception || (pod?.kind === "paper" ? "Paper POD, " + (pod?.scannedAt ? "scanned " + fmtStamp(pod.scannedAt) : "driver's copy not returned") : "Electronic POD")}</small>
                </div>
                <div className="ui-td is-num">{euro(j.price?.amount || 0)}</div>
                <div className="ui-td is-end">
                  <Btn size="sm" variant={stage === "awaiting" ? "secondary" : "primary"} onClick={act.run}>
                    {act.label}
                  </Btn>
                </div>
              </div>
            );
          })}
          {more.more(list.length)}
        </div>
      ) : (
        <Empty title="No invoices held for a POD" sub="Every priced job has its signed POD attached." />
      )}
      <Foot>
        <span>
          Approved prices held for a POD: <b>{euro(sum(list))}</b> on {plural(list.length, "job")}
        </span>
      </Foot>
    </Card>
  );
}

/* ── ready for invoicing ────────────────────────────────────────────── */

function ReadyTable({ s, sel, toggle, setMany, selected, doPost, cust, setCust }: SelProps & { s: OpsState }) {
  const f = derive(s).finance;
  const list = useMemo(
    () =>
      f.readyToInvoice
        .filter((j) => cust === "all" || j.customerId === cust)
        .slice()
        .sort((a, b) => a.customerId.localeCompare(b.customerId) || stamp(a).localeCompare(stamp(b))),
    [f.readyToInvoice, cust],
  );
  const ids = list.map((j) => j.id);
  const more = useMore(25);
  return (
    <Card
      pad={false}
      className="fi-card"
      title="Ready for invoicing"
      meta={plural(list.length, "job") + " priced with the POD attached, grouped by customer"}
      actions={<Toolbar s={s} jobs={f.readyToInvoice} cust={cust} setCust={setCust} selected={selected} doPost={doPost} setMany={setMany} />}
    >
      {list.length ? (
        <div className="ui-table fi-table fi-t-ready" style={cols("28px minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.1fr) minmax(0,1fr) 96px")}>
          <div className="ui-tr is-head">
            <HeadCheck ids={ids} sel={sel} setMany={setMany} />
            <span>Job</span>
            <span>Delivered</span>
            <span>Priced</span>
            <span>POD</span>
            <span className="is-num-head">Approved</span>
          </div>
          {more.cut(list).map((j, i) => (
            <div key={j.id} className={"ui-tr is-click" + (sel.has(j.id) ? " is-selected" : "")} style={rowI(i)} onClick={() => toggle(j.id, !sel.has(j.id))}>
              <div className="ui-td">
                <Check checked={sel.has(j.id)} onChange={(on) => toggle(j.id, on)} label={"Select " + j.ref} />
              </div>
              <div onClick={(e) => e.stopPropagation()} className="fi-cell">
                <JobCell s={s} job={j} />
              </div>
              <Delivered job={j} />
              <PricedCell job={j} />
              <div className="ui-td">
                <Chip tone="ok" dot>
                  POD attached
                </Chip>
              </div>
              <div className="ui-td is-num">{euro(j.price?.amount || 0)}</div>
            </div>
          ))}
          {more.more(list.length)}
        </div>
      ) : (
        <Empty title="Nothing ready to invoice" sub="Jobs land here once they are priced and their signed POD is attached." />
      )}
      <Foot>
        <span>
          Ready{cust === "all" ? "" : " for this customer"}: <b>{plural(list.length, "job")}</b>, <b>{euro(sum(list))}</b> of approved prices
        </span>
        <SimNote>Posting to Sage is simulated in this demo. Pulse records the batch; no invoice is created in Sage.</SimNote>
      </Foot>
    </Card>
  );
}

/* ── parts ──────────────────────────────────────────────────────────── */

function PricedCell({ job }: { job: Job }) {
  return (
    <div className="ui-td fi-two">
      <span>{job.price ? METHOD[job.price.method] : "Not priced"}</span>
      <small>{job.price ? job.price.by + ", " + fmtStamp(job.price.at) : ""}</small>
    </div>
  );
}

function HeadCheck({ ids, sel, setMany }: { ids: string[]; sel: Set<string>; setMany: (ids: string[], on: boolean) => void }) {
  const on = ids.filter((id) => sel.has(id)).length;
  if (!ids.length) return <span />;
  return (
    <span className="ui-td">
      <Check checked={on === ids.length} mixed={on > 0 && on < ids.length} onChange={() => setMany(ids, on < ids.length)} label={on === ids.length ? "Clear selection" : "Select all " + ids.length + " ready jobs"} />
    </span>
  );
}

function Toolbar({ s, jobs, cust, setCust, selected, doPost, setMany }: { s: OpsState; jobs: Job[]; cust: string; setCust: (id: string) => void; selected: string[]; doPost: (ids: string[]) => void; setMany: (ids: string[], on: boolean) => void }) {
  const picked = new Set(selected);
  const value = sum(s.jobs.filter((j) => picked.has(j.id)));
  return (
    <div className="fi-toolbar">
      {selected.length > 0 && (
        <div className="ui-bulk fi-bulk">
          <span>
            {num(selected.length)} selected, {euro(value)}
          </span>
          <Btn size="sm" onClick={() => doPost(selected)}>
            Post {plural(selected.length, "job")} to Sage
          </Btn>
          <Btn size="sm" onClick={() => setMany(selected, false)} aria-label="Clear selection">
            Clear
          </Btn>
        </div>
      )}
      <CustomerFilter s={s} jobs={jobs} value={cust} onPick={setCust} />
    </div>
  );
}

function Foot({ children }: { children: ReactNode }) {
  return <div className="fi-foot">{children}</div>;
}
