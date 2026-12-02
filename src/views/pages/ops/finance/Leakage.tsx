/* Leakage: delivered work that risks never being billed. Three lists, each a set of real job
   records with one action. Money is only stated where it is the sum of approved prices on the
   records shown; unpriced work shows counts, never an estimate. */

import { useMemo, type ReactNode } from "react";
import { Btn, Card, Chip, Empty } from "../../../../components/ui";
import { openOps } from "../../../../ops/store";
import { derive } from "../../../../ops/derive";
import { dayDiff, euro, kg } from "../../../../ops/time";
import type { Job, OpsState } from "../../../../ops/types";
import { Delivered, JobCell, Note, POD_LINE, cols, plural, podAction, rowI, sum, useMore } from "./shared";

/** The records the Leakage tab lists. Shared with the page head's tab count. */
export function leakage(s: OpsState) {
  const d = derive(s);
  const oldUnpriced = d.finance.unpricedOld.slice().sort((a, b) => a.date.localeCompare(b.date));
  const podEarlier = d.finance.podBlocking.filter((j) => dayDiff(j.date) < 0).sort((a, b) => a.date.localeCompare(b.date));
  const extrasUnpriced = d.pricing.unpriced.filter((j) => j.irregular && !!j.extras).sort((a, b) => a.date.localeCompare(b.date));
  const unique = new Set([...oldUnpriced, ...podEarlier, ...extrasUnpriced].map((j) => j.id)).size;
  return { oldUnpriced, podEarlier, extrasUnpriced, unique };
}

const priceIt = (j: Job) => openOps("Pricing", { pricingTab: j.irregular ? "queue" : "batch", pricingJob: j.id });

export function Leakage({ s }: { s: OpsState }) {
  const L = useMemo(() => leakage(s), [s]);
  const podOf = useMemo(() => new Map(s.pods.map((p) => [p.id, p])), [s.pods]);
  const held = sum(L.podEarlier);

  return (
    <>
      <Note>
        {plural(L.unique, "job record")} at risk of not being billed. {euro(held)} of approved prices is waiting on PODs from earlier days. The unpriced jobs have no approved price yet, so no value is shown for them. A job can sit in more than one list.
      </Note>

      <Section
        title="Delivered two or more days ago, still unpriced"
        meta={plural(L.oldUnpriced.length, "job") + ". No approved price on these records yet."}
        empty="Every job delivered two or more days ago has a price."
        jobs={L.oldUnpriced}
        head={["Job", "Delivered", "Load", "Why it waits", ""]}
        grid="minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.1fr) minmax(0,1.3fr) 80px"
        row={(j) => (
          <>
            <JobCell s={s} job={j} />
            <Delivered job={j} ago />
            <div className="ui-td">{plural(j.pallets, "pallet")}, {j.weightKg == null ? "weight missing" : kg(j.weightKg)}</div>
            <div className="ui-td fi-two">
              <span>{j.irregular ? "Irregular load, priced by hand" : "Agreed rate not yet approved"}</span>
              <small>{j.extras ? "Extra: " + j.extras : j.region}</small>
            </div>
            <div className="ui-td is-end">
              <Btn size="sm" variant="primary" onClick={() => priceIt(j)}>
                Price
              </Btn>
            </div>
          </>
        )}
      />

      <Section
        title="PODs outstanding from earlier days"
        meta={plural(L.podEarlier.length, "priced job") + " blocked from invoicing"}
        figure={
          <span className="fi-held">
            <b>{euro(held)}</b> approved prices held
          </span>
        }
        empty="No invoices from earlier days are waiting on a POD."
        jobs={L.podEarlier}
        head={["Job", "Delivered", "POD", "Approved", ""]}
        grid="minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.5fr) 96px 120px"
        row={(j) => {
          const pod = j.podId ? podOf.get(j.podId) : undefined;
          const stage = pod?.stage || "awaiting";
          const act = podAction(pod);
          return (
            <>
              <JobCell s={s} job={j} />
              <Delivered job={j} ago />
              <div className="ui-td fi-two">
                <span>
                  <Chip tone={stage === "exception" ? "bad" : stage === "scanned" ? "info" : "warn"} dot>
                    {POD_LINE[stage]}
                  </Chip>
                </span>
                <small title={pod?.exception}>{pod?.exception || "Driver's signed copy not returned"}</small>
              </div>
              <div className="ui-td is-num">{euro(j.price?.amount || 0)}</div>
              <div className="ui-td is-end">
                <Btn size="sm" onClick={act.run}>
                  {act.label}
                </Btn>
              </div>
            </>
          );
        }}
      />

      <Section
        title="Irregular loads with extra pieces, delivered and unpriced"
        meta={plural(L.extrasUnpriced.length, "job") + ". Extra pieces are the work most likely to be under-billed. No approved price yet."}
        empty="No irregular loads with extra pieces are waiting for a price."
        jobs={L.extrasUnpriced}
        head={["Job", "Delivered", "Extra pieces", "Load", ""]}
        grid="minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.8fr) minmax(0,1fr) 80px"
        row={(j) => (
          <>
            <JobCell s={s} job={j} />
            <Delivered job={j} ago />
            <div className="ui-td" title={j.extras}>
              {j.extras}
            </div>
            <div className="ui-td">{plural(j.pallets, "pallet")}, {j.weightKg == null ? "weight missing" : kg(j.weightKg)}</div>
            <div className="ui-td is-end">
              <Btn size="sm" variant="primary" onClick={() => priceIt(j)}>
                Price
              </Btn>
            </div>
          </>
        )}
      />
    </>
  );
}

function Section({ title, meta, figure, empty, jobs, head, grid, row }: {
  title: string;
  meta: string;
  figure?: ReactNode;
  empty: string;
  jobs: Job[];
  head: string[];
  grid: string;
  row: (j: Job) => ReactNode;
}) {
  const more = useMore(12);
  return (
    <Card pad={false} className="fi-card fi-leak" title={title} meta={meta} actions={figure}>
      {jobs.length ? (
        <div className="ui-table fi-table" style={cols(grid)}>
          <div className="ui-tr is-head">
            {head.map((h, i) => (
              <span key={i} className={h === "Approved" ? "is-num-head" : undefined}>
                {h}
              </span>
            ))}
          </div>
          {more.cut(jobs).map((j, i) => (
            <div key={j.id} className="ui-tr" style={rowI(i)}>
              {row(j)}
            </div>
          ))}
          {more.more(jobs.length)}
        </div>
      ) : (
        <Empty title="Nothing here" sub={empty} />
      )}
    </Card>
  );
}
