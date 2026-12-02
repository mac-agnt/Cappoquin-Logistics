/* Awaiting: paper dockets still with the drivers or not handed in, oldest first. The ones from
   before today hold priced work back from invoicing, so they lead, with a way into Finance. */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Btn, Card, Chip, Empty, Menu } from "../../../../components/ui";
import { useOps, openOps, scanPod, setUi } from "../../../../ops/store";
import { derive } from "../../../../ops/derive";
import { euro, fmtDay, fmtStamp, num } from "../../../../ops/time";
import { JobLink, toast } from "../kit";
import { cls, driverFor, oldestFirst, rowsOf, selectReceived, type PodRow } from "./parts";

const MoreIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="5" cy="12" r="1.7" />
    <circle cx="12" cy="12" r="1.7" />
    <circle cx="19" cy="12" r="1.7" />
  </svg>
);

export function AwaitingView({ focus, pick }: { focus: string | null; pick: (podId: string) => void }) {
  const s = useOps();
  const d = derive(s);
  const oldIds = new Set(d.pod.awaitingOld.map((p) => p.id));
  const old = rowsOf(s, d.pod.awaitingOld).sort(oldestFirst);
  const today = rowsOf(s, d.pod.awaiting.filter((p) => !oldIds.has(p.id))).sort(oldestFirst);
  const [leaving, setLeaving] = useState<Set<string>>(() => new Set());

  const scan = (r: PodRow) => {
    setLeaving((prev) => new Set(prev).add(r.pod.id));
    window.setTimeout(() => {
      scanPod(r.pod.id);
      selectReceived(r.pod.id);
      setLeaving((prev) => {
        const n = new Set(prev);
        n.delete(r.pod.id);
        return n;
      });
      toast("Scan read for " + r.job.ref, "Matched to " + r.job.id + ". It is in Received for a check.");
    }, 200);
  };

  if (!old.length && !today.length) {
    return (
      <Card>
        <Empty
          title="Every signed docket is back"
          sub="Nothing is waiting on a driver. Scanned dockets are in Received until someone checks them."
          action={<Btn size="sm" onClick={() => setUi({ podTab: "received" })}>Open Received</Btn>}
        />
      </Card>
    );
  }

  return (
    <div className="pd-stack">
      {old.length > 0 && (
        <Card
          pad={false}
          title="From before today"
          meta={num(old.length) + (old.length === 1 ? " signed docket" : " signed dockets") + " not handed in. Billing waits on them."}
          actions={<Btn size="sm" onClick={() => openOps("Finance", { financeTab: "readiness" })}>Open Finance</Btn>}
        >
          {d.finance.podBlocking.length > 0 && (
            <p className="pd-hold">
              <b>{euro(d.finance.blockedValue)}</b> of priced work across {num(d.finance.podBlocking.length)} {d.finance.podBlocking.length === 1 ? "job is" : "jobs is"} held
              from invoicing until its POD is attached.
            </p>
          )}
          <AwaitTable rows={old} past focus={focus} leaving={leaving} onScan={scan} onPick={pick} />
        </Card>
      )}
      {today.length > 0 && (
        <Card
          pad={false}
          title="Still with drivers"
          meta={num(today.length) + " delivered today. Signed copies come back with the drivers this evening."}
          style={{ "--i": 1 } as CSSProperties}
        >
          <AwaitTable rows={today} focus={focus} leaving={leaving} onScan={scan} onPick={pick} />
        </Card>
      )}
    </div>
  );
}

function AwaitTable({ rows, past, focus, leaving, onScan, onPick }: {
  rows: PodRow[];
  past?: boolean;
  focus: string | null;
  leaving: Set<string>;
  onScan: (r: PodRow) => void;
  onPick: (podId: string) => void;
}) {
  const s = useOps();
  const focused = useRef<HTMLDivElement>(null);
  useEffect(() => {
    focused.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focus]);
  return (
    <div className="ui-table pd-await" role="table" aria-label={past ? "Dockets from before today" : "Dockets still with drivers"}>
      <div className="ui-tr is-head" role="row">
        <span className="ui-td" role="columnheader">Reference</span>
        <span className="ui-td pd-c-when" role="columnheader">Delivered</span>
        <span className="ui-td pd-c-dest" role="columnheader">Destination</span>
        <span className="ui-td pd-c-where" role="columnheader">Docket</span>
        <span className="ui-td pd-c-status" role="columnheader">Status</span>
        <span className="ui-td is-end" role="columnheader">
          <span className="pd-sr">Actions</span>
        </span>
      </div>
      {rows.map((r, i) => {
        const drv = driverFor(s, r.job);
        const holds = !!r.job.price && !r.job.invoiced;
        const on = focus === r.pod.id;
        return (
          <div
            key={r.pod.id}
            ref={on ? focused : undefined}
            role="row"
            className={cls("ui-tr", on && "is-selected", leaving.has(r.pod.id) && "pd-leave")}
            style={{ "--i": Math.min(i, 12) } as CSSProperties}
          >
            <span className="ui-td pd-two" role="cell">
              <JobLink job={r.job} />
              <small>{r.c?.short}</small>
            </span>
            <span className="ui-td pd-two pd-c-when" role="cell">
              <b>{r.job.deliveredAt ? fmtStamp(r.job.deliveredAt) : fmtDay(r.job.date)}</b>
              <small>{r.job.recipient ? "Signed by " + r.job.recipient : "Delivered"}</small>
            </span>
            <span className="ui-td pd-two pd-c-dest" role="cell">
              <b>{r.job.delivery.name}</b>
              <small>{r.job.delivery.town}, Co. {r.job.delivery.county}</small>
            </span>
            <span className="ui-td pd-two pd-c-where" role="cell">
              {past || !drv ? (
                <>
                  <b>Not handed in</b>
                  <small>Driver back {fmtDay(r.job.date).toLowerCase()} evening</small>
                </>
              ) : (
                <>
                  <b>With {drv.name}</b>
                  <small>{drv.code}, back this evening</small>
                </>
              )}
            </span>
            <span className="ui-td pd-c-status" role="cell">
              {past ? (
                holds ? <Chip tone="bad" dot>Blocks billing</Chip> : <Chip tone="warn" dot>Overdue</Chip>
              ) : (
                <Chip tone="neutral">Due tonight</Chip>
              )}
            </span>
            <span className="ui-td is-end pd-row-acts" role="cell">
              <Btn size="sm" variant="primary" onClick={() => onScan(r)}>Upload scan</Btn>
              <Menu
                label={"More for " + r.job.ref}
                align="end"
                trigger={(open, toggle) => (
                  <button type="button" className="ui-icon-btn pd-more-btn" aria-label={"More for " + r.job.ref} aria-expanded={open} onClick={toggle}>
                    <MoreIcon />
                  </button>
                )}
                items={[
                  { label: "Choose an image from this computer", onSelect: () => onPick(r.pod.id) },
                  { label: "Open job", onSelect: () => setUi({ jobId: r.job.id }) },
                  ...(holds ? [{ label: "Open Finance", onSelect: () => openOps("Finance", { financeTab: "readiness" }) }] : []),
                ]}
              />
            </span>
          </div>
        );
      })}
    </div>
  );
}
