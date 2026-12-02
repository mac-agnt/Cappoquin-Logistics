/* Batch review: regular deliveries (not irregular) grouped by repeat customer, each at the rate
   the customer already agreed or the regular template. Thomas ticks the rows and approves them in
   one go (priceBatch). Customers priced by quote have no agreed rate, so they are never batched:
   the page says so and sends them to the queue. Irregular jobs never appear here. */

import { useState, type CSSProperties } from "react";
import { Btn, Card, Check, Chip } from "../../../../components/ui";
import { derive, suggest } from "../../../../ops/derive";
import { priceBatch, setUi, useOps } from "../../../../ops/store";
import { euro, fmtDay } from "../../../../ops/time";
import type { Customer, Job } from "../../../../ops/types";
import { JobLink, toast } from "../kit";
import { Ico, P } from "./icons";
import { BASIS_LABEL } from "./JobPanel";

/** "today", "yesterday" or "Mon 23 Nov". */
const dayWord = (ymd: string) => {
  const f = fmtDay(ymd);
  return /^(Today|Yesterday|Tomorrow)$/.test(f) ? f.toLowerCase() : f;
};

interface Row {
  job: Job;
  agreed: number | null;
}

export function BatchReview() {
  const s = useOps();
  const d = derive(s);
  const batches = d.pricing.batches;
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  const [leaving, setLeaving] = useState<string[]>([]);

  const jobsN = batches.reduce((t, b) => t + b.jobs.length, 0);
  const total = batches.reduce((t, b) => t + b.total, 0);
  const quote = s.customers
    .filter((c) => c.pricing.kind === "quote" && c.divisions.includes("transport"))
    .map((c) => ({ c, n: d.pricing.queue.filter((j) => j.customerId === c.id).length }));
  const quoteJobs = quote.reduce((t, q) => t + q.n, 0);

  const rowsOf = (jobs: Job[]): Row[] =>
    jobs
      .map((job) => ({ job, agreed: suggest(job, s).agreed }))
      .sort((a, b) => a.job.date.localeCompare(b.job.date) || a.job.ref.localeCompare(b.job.ref));

  function toggle(cid: string, rows: Row[]) {
    if (open === cid) {
      setOpen(null);
      return;
    }
    setOpen(cid);
    // Opening a customer ticks every row that has an agreed rate; untick the ones to hold back.
    setPicked((p) => (p[cid] ? p : { ...p, [cid]: rows.filter((r) => r.agreed != null).map((r) => r.job.id) }));
  }

  function approve(c: Customer, rows: Row[]) {
    const ids = new Set(picked[c.id] || []);
    const items = rows.filter((r) => ids.has(r.job.id) && r.agreed != null && !r.job.price).map((r) => ({ jobId: r.job.id, amount: r.agreed as number }));
    if (!items.length) return;
    const sum = items.reduce((t, i) => t + i.amount, 0);
    setLeaving(items.map((i) => i.jobId));
    window.setTimeout(() => {
      priceBatch(items, c.id);
      setLeaving([]);
      setPicked((p) => ({ ...p, [c.id]: [] }));
      if (items.length === rows.length) setOpen(null);
      toast(
        "Approved " + items.length + " " + c.short + (items.length === 1 ? " job" : " jobs") + " at agreed rates, " + euro(sum),
        "Eureka updated (simulated)",
      );
    }, 220);
  }

  return (
    <div className="pr-batch-page">
      <div className="pr-batch-sum">
        <p>
          <b key={"j" + jobsN} className="pr-tick">
            {jobsN}
          </b>{" "}
          regular {jobsN === 1 ? "job" : "jobs"} from {batches.length} repeat {batches.length === 1 ? "customer" : "customers"},{" "}
          <b key={"t" + total} className="pr-tick">
            {euro(total)}
          </b>{" "}
          at agreed rates. Irregular loads stay in the pricing queue.
        </p>
      </div>

      {quote.length > 0 && (
        <div className="pr-quote">
          <span className="pr-quote-ico">
            <Ico d={P.tag} size={15} />
          </span>
          <div>
            <b>No agreed rate for {quote.map((q) => q.c.short).join(", ").replace(/, ([^,]*)$/, " and $1")}</b>
            <span>
              They are priced by quote, job by job, so Pulse does not batch them or make up a rate.{" "}
              {quoteJobs ? quoteJobs + (quoteJobs === 1 ? " job is" : " jobs are") + " waiting in the pricing queue." : "Nothing of theirs is waiting."}
            </span>
          </div>
          <Btn size="sm" onClick={() => setUi({ pricingTab: "queue", pricingJob: d.pricing.queue.find((j) => quote.some((q) => q.c.id === j.customerId))?.id ?? null })}>
            Open pricing queue
          </Btn>
        </div>
      )}

      {batches.length === 0 ? (
        <Card>
          <div className="pr-batch-none">
            <b>No regular jobs waiting</b>
            <span>Every regular delivery has its agreed rate approved.</span>
          </div>
        </Card>
      ) : (
        <div className="pr-batches">
          {batches.map((b, bi) => {
            const c = b.customer;
            const rows = rowsOf(b.jobs);
            const isOpen = open === c.id;
            const sel = new Set(picked[c.id] || []);
            const pickable = rows.filter((r) => r.agreed != null);
            const chosen = pickable.filter((r) => sel.has(r.job.id));
            const chosenSum = chosen.reduce((t, r) => t + (r.agreed || 0), 0);
            const noRate = rows.length - pickable.length;
            const dates = [...new Set(rows.map((r) => r.job.date))];
            return (
              <Card key={c.id} className={"pr-batch" + (isOpen ? " is-open" : "")} pad={false} style={{ "--i": Math.min(bi, 8) } as CSSProperties}>
                <div className="pr-batch-head">
                  <div className="pr-batch-who">
                    <b>{c.name}</b>
                    <span>
                      <Chip tone="accent">{BASIS_LABEL[c.pricing.kind]}</Chip>
                      {rows.length} {rows.length === 1 ? "job" : "jobs"} · delivered {dates.length === 1 ? dayWord(dates[0]) : dayWord(dates[0]) + " to " + dayWord(dates[dates.length - 1])}
                    </span>
                  </div>
                  <div className="pr-batch-total">
                    <b>{euro(b.total)}</b>
                    <small>at agreed rates</small>
                  </div>
                </div>
                <p className="pr-batch-note">{c.pricing.note}</p>
                {noRate > 0 && (
                  <p className="pr-batch-warn">
                    {noRate} {noRate === 1 ? "job has" : "jobs have"} no agreed rate on file. Pulse leaves {noRate === 1 ? "it" : "them"} for you to price by hand.
                  </p>
                )}

                {isOpen && (
                  <div className="pr-batch-body">
                    <div className="pr-batch-bar">
                      <Check
                        checked={chosen.length > 0 && chosen.length === pickable.length}
                        mixed={chosen.length > 0 && chosen.length < pickable.length}
                        onChange={(on) => setPicked((p) => ({ ...p, [c.id]: on ? pickable.map((r) => r.job.id) : [] }))}
                        label={"Select all " + c.short + " jobs"}
                      />
                      <span className="pr-batch-count">
                        {chosen.length} of {pickable.length} selected
                      </span>
                      <span className="ui-spacer" />
                      {chosen.length > 0 ? (
                        <div className="ui-bulk pr-bulk">
                          <span>{euro(chosenSum)}</span>
                          <Btn size="sm" icon={<Ico d={P.check} size={13} sw={2.2} />} onClick={() => approve(c, rows)}>
                            Approve {chosen.length} at agreed rates
                          </Btn>
                        </div>
                      ) : (
                        <span className="pr-batch-hint">Tick the jobs to approve</span>
                      )}
                    </div>
                    <div className="ui-table pr-batch-table" style={{ "--cols": "18px minmax(0,1.1fr) minmax(0,1.5fr) 64px 92px" } as CSSProperties}>
                      <div className="ui-tr is-head">
                        <span />
                        <span className="ui-td">Reference</span>
                        <span className="ui-td">Delivered to</span>
                        <span className="ui-td is-num">Pallets</span>
                        <span className="ui-td is-num">Agreed</span>
                      </div>
                      <div className="pr-batch-rows">
                        {rows.map((r, i) => {
                          const on = sel.has(r.job.id);
                          const can = r.agreed != null;
                          return (
                            <div
                              key={r.job.id}
                              className={"ui-tr" + (can ? " is-click" : "") + (on ? " is-selected" : "") + (leaving.includes(r.job.id) ? " pr-out" : "")}
                              style={{ "--i": Math.min(i, 12) } as CSSProperties}
                              onClick={() =>
                                can && setPicked((p) => ({ ...p, [c.id]: on ? (p[c.id] || []).filter((x) => x !== r.job.id) : [...(p[c.id] || []), r.job.id] }))
                              }
                            >
                              {can ? (
                                <Check
                                  checked={on}
                                  onChange={(next) =>
                                    setPicked((p) => ({ ...p, [c.id]: next ? [...(p[c.id] || []), r.job.id] : (p[c.id] || []).filter((x) => x !== r.job.id) }))
                                  }
                                  label={"Select " + r.job.ref}
                                />
                              ) : (
                                <span />
                              )}
                              <span className="ui-td">
                                <span className="pr-two">
                                  <b onClick={(e) => e.stopPropagation()}>
                                    <JobLink job={r.job} />
                                  </b>
                                  <small>{fmtDay(r.job.date)}</small>
                                </span>
                              </span>
                              <span className="ui-td">
                                <span className="pr-two">
                                  <b>{r.job.delivery.town}</b>
                                  <small>{r.job.region}</small>
                                </span>
                              </span>
                              <span className="ui-td is-num">{r.job.pallets}</span>
                              <span className="ui-td is-num">{can ? euro(r.agreed as number) : <span className="pr-norate">No agreed rate</span>}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <div className="pr-batch-foot">
                  <Btn size="sm" variant={isOpen ? "ghost" : "secondary"} onClick={() => toggle(c.id, rows)} aria-expanded={isOpen}>
                    <Ico d={isOpen ? P.chevron : P.list} size={14} className={isOpen ? "pr-flip" : undefined} />
                    {isOpen ? "Hide jobs" : "Review " + rows.length + (rows.length === 1 ? " job" : " jobs")}
                  </Btn>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
