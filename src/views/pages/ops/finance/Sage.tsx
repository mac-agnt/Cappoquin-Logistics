/* Sage reconciliation: the batches posted from Pulse this session (simulated), each checked
   against the job records it carries; what is ready but not yet posted, by customer; and the
   earlier batches recorded on job history. Every value is a sum of approved job prices. */

import { useMemo, useState } from "react";
import { Btn, Card, Chip, Empty } from "../../../../components/ui";
import { setUi } from "../../../../ops/store";
import { derive } from "../../../../ops/derive";
import { euro, fmtStamp, num } from "../../../../ops/time";
import type { Job, OpsState } from "../../../../ops/types";
import { SimNote } from "../kit";
import { Delivered, JobCell, Note, cols, plural, post, rowI, sum, useMore } from "./shared";

interface BatchRow {
  id: string;
  at: string;
  jobs: Job[];
  /** What the batch header says, for session batches. */
  header?: { jobs: number; value: number };
}

export function Sage({ s }: { s: OpsState }) {
  const d = derive(s);
  const ready = d.finance.readyToInvoice;

  const { session, earlier } = useMemo(() => {
    const byBatch = new Map<string, Job[]>();
    for (const j of s.jobs) {
      if (!j.invoiced) continue;
      const list = byBatch.get(j.invoiced.batch) || [];
      list.push(j);
      byBatch.set(j.invoiced.batch, list);
    }
    const sessionIds = new Set(s.sageBatches.map((b) => b.id));
    const session: BatchRow[] = s.sageBatches.map((b) => ({ id: b.id, at: b.at, jobs: byBatch.get(b.id) || [], header: { jobs: b.jobs, value: b.value } }));
    const earlier: BatchRow[] = [...byBatch.entries()]
      .filter(([id]) => !sessionIds.has(id))
      .map(([id, jobs]) => ({ id, at: jobs.reduce((m, j) => (j.invoiced!.at < m ? j.invoiced!.at : m), jobs[0].invoiced!.at), jobs }))
      .sort((a, b) => b.at.localeCompare(a.at));
    return { session, earlier };
  }, [s.jobs, s.sageBatches]);

  const byCustomer = useMemo(() => {
    const m = new Map<string, Job[]>();
    for (const j of ready) {
      const list = m.get(j.customerId) || [];
      list.push(j);
      m.set(j.customerId, list);
    }
    return [...m.entries()]
      .map(([id, jobs]) => ({ customer: s.customers.find((c) => c.id === id)!, jobs, value: sum(jobs) }))
      .sort((a, b) => b.value - a.value);
  }, [ready, s.customers]);

  const sessionJobs = session.reduce((t, b) => t + b.jobs.length, 0);
  const sessionValue = session.reduce((t, b) => t + sum(b.jobs), 0);
  const more = useMore(8);

  return (
    <>
      <Note>
        Posted this session: {plural(session.length, "batch", "batches")}, {plural(sessionJobs, "job")}, {euro(sessionValue)}. Ready, not yet posted: {plural(ready.length, "job")}, {euro(d.finance.readyValue)}. All Sage postings in this demo are simulated.
      </Note>

      <Card pad={false} className="fi-card" title="Posted this session" meta="Each batch checked against the job records it carries">
        {session.length ? (
          <BatchTable s={s} rows={session} />
        ) : (
          <Empty
            title="No batches posted this session"
            sub="Jobs that are priced with their POD attached wait under Ready for invoicing until you post them."
            action={
              <Btn size="sm" onClick={() => setUi({ financeTab: "readiness" })}>
                Review ready jobs
              </Btn>
            }
          />
        )}
      </Card>

      <Card pad={false} className="fi-card" title="Ready, not yet posted" meta={plural(ready.length, "job") + " across " + plural(byCustomer.length, "customer") + ", priced with the POD attached"}>
        {byCustomer.length ? (
          <div className="ui-table fi-table fi-t-cust" style={cols("minmax(0,1.6fr) 96px 80px 112px 150px")}>
            <div className="ui-tr is-head">
              <span>Customer</span>
              <span>Sage account</span>
              <span className="is-num-head">Jobs</span>
              <span className="is-num-head">Approved</span>
              <span />
            </div>
            {more.cut(byCustomer).map((r, i) => (
              <div key={r.customer.id} className="ui-tr" style={rowI(i)}>
                <div className="ui-td fi-two">
                  <span className="fi-strong">{r.customer.name}</span>
                  <small>{r.customer.pricing.kind === "rate" ? "Agreed rate card" : r.customer.pricing.kind === "template" ? "Regular template" : "Priced by quote"}</small>
                </div>
                <div className="ui-td fi-mono">{r.customer.accountRef}</div>
                <div className="ui-td is-num">{num(r.jobs.length)}</div>
                <div className="ui-td is-num">{euro(r.value)}</div>
                <div className="ui-td is-end">
                  <Btn size="sm" variant="primary" onClick={() => post(r.jobs.map((j) => j.id))}>
                    Post {plural(r.jobs.length, "job")}
                  </Btn>
                </div>
              </div>
            ))}
            {more.more(byCustomer.length)}
          </div>
        ) : (
          <Empty title="Nothing waiting to post" sub="Every ready job has been posted to Sage." />
        )}
        <div className="fi-foot">
          <span>
            Total ready: <b>{plural(ready.length, "job")}</b>, <b>{euro(d.finance.readyValue)}</b> of approved prices. Matches Billing readiness.
          </span>
          <SimNote>Posting to Sage is simulated in this demo. Pulse records the batch on each job; no invoice is created in Sage.</SimNote>
        </div>
      </Card>

      <Card pad={false} className="fi-card" title="Earlier batches on job records" meta={plural(earlier.length, "batch", "batches") + " recorded in job history, newest first"}>
        {earlier.length ? <BatchTable s={s} rows={earlier} limit={6} /> : <Empty title="No earlier batches" sub="Batches appear here once jobs carry a Sage posting." />}
      </Card>
    </>
  );
}

function BatchTable({ s, rows, limit = 50 }: { s: OpsState; rows: BatchRow[]; limit?: number }) {
  const [open, setOpen] = useState<string | null>(rows[0]?.header ? rows[0].id : null);
  const more = useMore(limit);
  return (
    <div className="ui-table fi-table fi-t-batch" style={cols("20px minmax(0,1fr) minmax(0,1.1fr) 72px 112px minmax(0,1.6fr)")}>
      <div className="ui-tr is-head">
        <span />
        <span>Batch</span>
        <span>Posted</span>
        <span className="is-num-head">Jobs</span>
        <span className="is-num-head">Approved</span>
        <span>Status</span>
      </div>
      {more.cut(rows).map((b, i) => {
        const value = sum(b.jobs);
        const agrees = !b.header || (b.header.jobs === b.jobs.length && b.header.value === value);
        const isOpen = open === b.id;
        return (
          <div key={b.id} className="fi-batch">
            <button type="button" className="ui-tr is-click fi-batch-row" style={rowI(i)} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : b.id)}>
              <span className="ui-td fi-chev" aria-hidden="true">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </span>
              <span className="ui-td fi-strong fi-mono">{b.id}</span>
              <span className="ui-td">{fmtStamp(b.at)}</span>
              <span className="ui-td is-num">{num(b.jobs.length)}</span>
              <span className="ui-td is-num">{euro(value)}</span>
              <span className="ui-td fi-chips">
                <Chip tone="ok" dot>
                  Posted to Sage (simulated)
                </Chip>
                {b.header && (
                  <Chip tone={agrees ? "accent" : "warn"}>{agrees ? "Agrees with " + plural(b.jobs.length, "job record") : "Header says " + b.header.jobs + " jobs, " + euro(b.header.value)}</Chip>
                )}
              </span>
            </button>
            {isOpen && (
              <div className="fi-batch-jobs">
                <div className="ui-table fi-table fi-t-bjobs" style={cols("minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.2fr) 96px")}>
                  {b.jobs
                    .slice()
                    .sort((x, y) => x.customerId.localeCompare(y.customerId) || (x.deliveredAt || x.date).localeCompare(y.deliveredAt || y.date))
                    .slice(0, 60)
                    .map((j, k) => (
                      <div key={j.id} className="ui-tr" style={rowI(k)}>
                        <JobCell s={s} job={j} />
                        <Delivered job={j} />
                        <div className="ui-td">
                          <Chip tone="ok">Posted to Sage (simulated)</Chip>
                        </div>
                        <div className="ui-td is-num">{euro(j.price?.amount || 0)}</div>
                      </div>
                    ))}
                  {b.jobs.length > 60 && <p className="fi-cap">First 60 of {num(b.jobs.length)} jobs shown. The batch total covers all of them.</p>}
                </div>
              </div>
            )}
          </div>
        );
      })}
      {more.more(rows.length)}
    </div>
  );
}
