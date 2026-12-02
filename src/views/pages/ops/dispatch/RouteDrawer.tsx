/* One run opened from Dispatch (ui.dispatchRoute): its stops with the docket checklist, the
   dispatch pack (prepare, send to the print queue, confirm printed, print in the browser) and the
   release. Print states stay distinct; only a person pressing "Confirm printed" makes a pack printed. */

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Btn, Chip, Drawer, Empty, Seg, type MenuItem } from "../../../../components/ui";
import { setUi, assignDriver, assignJob, preparePack, requestPrint, confirmPrinted, releaseRoute } from "../../../../ops/store";
import { readiness, type RouteLoad } from "../../../../ops/derive";
import { fmtDay, fmtStamp, kg, num } from "../../../../ops/time";
import type { Job, OpsState, Route } from "../../../../ops/types";
import { JobLink, PrintChip, SimNote, custOf, toast } from "../kit";
import { PackDocument } from "./PackDocument";
import { DriverMenu, Dots, LoadBar, RunMenu, Tick, canRelease, cls, loadOf, packInfo, plural, runItems, type PackInfo } from "./parts";

type Tab = "stops" | "pack";

export function RouteDrawer({ s, routeId }: { s: OpsState; routeId: string }) {
  const route = s.routes.find((r) => r.id === routeId);
  const [tab, setTab] = useState<Tab>("stops");
  const [leaving, setLeaving] = useState<string[]>([]);
  useEffect(() => setTab("stops"), [routeId]);
  if (!route) return null;
  const l = loadOf(s, route);
  const p = packInfo(l);
  const close = () => setUi({ dispatchRoute: null });

  const prepare = () => {
    preparePack(route.id);
    setTab("pack");
    const copies = p.docketJobs.filter((j) => j.docs.original).reduce((t, j) => t + (j.docs.copies >= 2 ? 2 : 1), 0);
    toast(route.code + " dispatch pack prepared", "Manifest for " + plural(l.jobs.length, "stop") + " and " + plural(copies, "docket copy", "docket copies") + ". Not printed yet.");
  };
  const queue = () => {
    requestPrint(route.id);
    toast(route.code + " pack sent to the print queue", "Print queue simulated, nothing printed yet. Confirm when the pack is in the tray.");
  };
  const confirm = () => {
    confirmPrinted(route.id);
    toast(route.code + " pack confirmed printed", "Docket copies on " + plural(p.docketJobs.filter((j) => j.docs.customerCopy).length, "job") + " now count as printed.");
  };
  const printInBrowser = () => {
    if (route.pack === "prepared" && !p.stale) requestPrint(route.id);
    toast(
      "Print dialog opened for " + route.code,
      route.pack === "printed"
        ? "A reprint. The pack is already confirmed printed; Pulse cannot see the printer."
        : "Pulse cannot see the printer. Confirm printed once the pages are in the tray.",
    );
    window.setTimeout(() => window.print(), 60);
  };
  const release = () => {
    releaseRoute(route.id);
    toast(route.code + " released for dispatch", "Eureka plan update simulated.");
  };
  const move = (job: Job, to: Route | null) => {
    setLeaving((x) => x.concat(job.id));
    window.setTimeout(() => {
      assignJob(job.id, to ? to.id : null);
      setLeaving((x) => x.filter((id) => id !== job.id));
      if (to) {
        const after = loadOf(s, to);
        toast(job.ref + " moved to " + to.code, num(after.pallets + job.pallets) + " of " + num(after.palletCap) + " pallets on " + to.code + " after. Eureka plan update simulated.");
      } else toast(job.ref + " taken off " + route.code, "It is back in Not on a run.");
    }, 190);
  };

  return (
    <>
      <Drawer
        open
        onClose={close}
        width={1060}
        title={route.code + " " + route.name}
        sub={
          <>
            {fmtDay(route.date)}, departs {route.depart}. {l.vehicle ? l.vehicle.kind + " " + l.vehicle.reg : "No vehicle"},{" "}
            {l.driver ? "driver " + l.driver : "no driver yet"}
          </>
        }
        actions={
          <Seg
            size="sm"
            label="Run view"
            value={tab}
            onPick={(id) => setTab(id as Tab)}
            items={[
              { id: "stops", label: "Stops", count: l.jobs.length },
              { id: "pack", label: "Dispatch pack" },
            ]}
          />
        }
      >
        <div className="dp-rd">
          <PackBar l={l} p={p} onPrepare={prepare} onQueue={queue} onConfirm={confirm} onPrint={printInBrowser} onRelease={release} />
          {!route.driverId && !route.released && (
            <div className="dp-warnbox">
              <div>
                <b>No driver on {route.code} yet</b>
                <span>Its {plural(l.jobs.length, "job")} cannot be ready until someone is assigned.</span>
              </div>
              <DriverMenu
                s={s}
                route={route}
                onPick={(id, name) => {
                  assignDriver(route.id, id);
                  toast(name + " on " + route.code + " tomorrow", "Driver change in Eureka simulated.");
                }}
              />
            </div>
          )}
          {tab === "stops" ? (
            <Stops s={s} l={l} leaving={leaving} onMove={move} />
          ) : route.pack === "none" ? (
            <Empty
              title="No dispatch pack yet"
              sub={"Prepare it to build the manifest for " + plural(l.jobs.length, "stop") + " and the docket copies for " + plural(p.docketJobs.length, "job") + "."}
            />
          ) : (
            <PackDocument l={l} s={s} />
          )}
        </div>
      </Drawer>
      {route.pack !== "none" &&
        createPortal(
          <div className="dp-printroot" data-theme="light" aria-hidden="true">
            <PackDocument l={l} s={s} />
          </div>,
          document.body,
        )}
    </>
  );
}

/* ── pack bar: where the pack is and the one next step ─────────────────── */

const STEPS: { id: "prepared" | "requested" | "printed"; label: string }[] = [
  { id: "prepared", label: "Prepared" },
  { id: "requested", label: "Print requested" },
  { id: "printed", label: "Confirmed printed" },
];
const ORDER = { none: 0, prepared: 1, requested: 2, printed: 3 } as const;

function PackBar({ l, p, onPrepare, onQueue, onConfirm, onPrint, onRelease }: {
  l: RouteLoad;
  p: PackInfo;
  onPrepare: () => void;
  onQueue: () => void;
  onConfirm: () => void;
  onPrint: () => void;
  onRelease: () => void;
}) {
  const r = l.route;
  const at = r.packAt ? fmtStamp(r.packAt) : "";
  const releasable = canRelease(l);
  const reached = p.stale ? 0 : ORDER[r.pack];
  let head: string;
  let detail: string;
  if (r.released) {
    head = "Released for dispatch";
    detail = "Eureka plan update simulated. The paper pack travels with the driver.";
  } else if (r.pack === "none") {
    head = "No dispatch pack yet";
    detail = p.docketJobs.length
      ? "Prepare builds the manifest and the docket copies for " + plural(p.docketJobs.length - p.missing.length, "job") + "."
      : "No stop on this run needs a customer docket. The pack is the manifest only.";
  } else if (p.stale) {
    head = "Pack needs preparing again";
    detail = p.toPrepare.length
      ? p.toPrepare.map((j) => j.ref).join(", ") + (p.toPrepare.length === 1 ? " was" : " were") + " added after the pack was prepared."
      : plural(p.notPrinted.length, "job") + " on this run " + (p.notPrinted.length === 1 ? "has" : "have") + " copies not confirmed printed.";
  } else if (r.pack === "prepared") {
    head = "Prepared " + at;
    detail = "Manifest and " + plural(p.copies, "docket copy", "docket copies") + " ready. Nothing has gone to a printer.";
  } else if (r.pack === "requested") {
    head = "Print requested " + at;
    detail = "Not confirmed yet. Confirm when the pack is in the tray.";
  } else {
    head = "Confirmed printed " + at;
    detail = releasable ? "Every stop is ready. Release the run when the van is loaded." : "Paper copies printed. Some stops still need a look below.";
  }

  const step =
    r.released ? null : r.pack === "none" || p.stale ? (
      <Btn variant={releasable ? "secondary" : "primary"} onClick={onPrepare}>
        {r.pack === "none" ? "Prepare dispatch pack" : "Prepare again"}
      </Btn>
    ) : r.pack === "prepared" ? (
      <Btn variant={releasable ? "secondary" : "primary"} onClick={onQueue}>
        Send to print queue
      </Btn>
    ) : r.pack === "requested" ? (
      <Btn variant={releasable ? "secondary" : "primary"} onClick={onConfirm}>
        Confirm printed
      </Btn>
    ) : null;

  return (
    <section className={cls("dp-packbar", p.stale && "is-stale", r.released && "is-released")} aria-label="Dispatch pack">
      <ol className="dp-steps">
        {STEPS.map((st, i) => {
          const done = reached > i;
          const current = reached === i + 1;
          return (
            <li key={st.id} className={cls(done && "is-done", current && "is-current", "is-" + st.id)}>
              <i aria-hidden="true" />
              <span>{st.label}</span>
            </li>
          );
        })}
      </ol>
      <div className="dp-packbar-main">
        <div className="dp-packbar-text">
          <b>{head}</b>
          <span>{detail}</span>
        </div>
        <div className="dp-packbar-acts">
          {r.pack !== "none" && !p.stale && (
            <Btn variant="ghost" onClick={onPrint}>
              Print in browser
            </Btn>
          )}
          {step}
          {releasable && (
            <Btn variant="primary" onClick={onRelease}>
              Release run
            </Btn>
          )}
          {r.released && <Chip tone="ok" dot>Released</Chip>}
        </div>
      </div>
      {!r.released && (
        <SimNote>
          {r.pack === "requested"
            ? "Print queue simulated, nothing printed yet. Only a person pressing Confirm printed marks the pack printed."
            : releasable
              ? "Release updates the run in Eureka (simulated)."
              : "Sending to the print queue is simulated. Nothing counts as printed until someone confirms it."}
        </SimNote>
      )}
    </section>
  );
}

/* ── stops with the docket checklist ──────────────────────────────────── */

function Stops({ s, l, leaving, onMove }: { s: OpsState; l: RouteLoad; leaving: string[]; onMove: (j: Job, to: Route | null) => void }) {
  if (!l.jobs.length) return <Empty title="No stops on this run" sub="Assign jobs from Not on a run on the Dispatch page." />;
  return (
    <div className="dp-stopwrap">
      <div className="dp-rd-sum">
        <LoadBar label="Pallets" used={l.pallets} cap={l.palletCap} unit="pallets" />
        <LoadBar label="Weight" used={l.kg} cap={l.kgCap} unit="kg" />
        <span className="dp-rd-sum-n">
          <b>
            {l.ready} of {l.jobs.length}
          </b>{" "}
          ready
        </span>
        <span className="dp-rd-sum-n">
          <b>{l.copies}</b> docket copies
        </span>
      </div>
      {l.over && <p className="dp-over">Over the vehicle spec on paper. Pallet and weight arithmetic only; check the load before it leaves.</p>}
      <div className="dp-stops" role="table" aria-label={"Stops on " + l.route.code}>
        <div className="dp-st is-head" role="row">
          <span role="columnheader">#</span>
          <span role="columnheader">Job</span>
          <span role="columnheader">Deliver to</span>
          <span role="columnheader" className="is-num">
            Load
          </span>
          <span role="columnheader">Original received</span>
          <span role="columnheader">Customer copy prepared</span>
          <span role="columnheader">Return POD copy prepared</span>
          <span role="columnheader">Print status</span>
          <span role="columnheader">Ready for dispatch</span>
          <span role="columnheader" className="dp-sr">
            Actions
          </span>
        </div>
        {l.jobs.map((j, i) => (
          <StopRow key={j.id + ":" + j.ref} s={s} j={j} n={i + 1} route={l.route} leaving={leaving.includes(j.id)} onMove={onMove} />
        ))}
      </div>
      <SimNote>Capacity is pallet and weight arithmetic from the vehicle spec. It is not route optimisation, capacity validation or GPS tracking.</SimNote>
    </div>
  );
}

function StopRow({ s, j, n, route, leaving, onMove }: { s: OpsState; j: Job; n: number; route: Route; leaving: boolean; onMove: (j: Job, to: Route | null) => void }) {
  const c = custOf(s, j.customerId);
  const r = readiness(j, s);
  const items: MenuItem[] = [
    { label: "Open job", onSelect: () => setUi({ jobId: j.id }) },
    "divider",
    ...(route.released ? [] : runItems(s, j, (to) => onMove(j, to), route.id).map((it) => (it === "divider" ? it : { ...it, label: "Move to " + it.label }))),
    ...(route.released ? [] : (["divider", { label: "Take off this run", danger: true, onSelect: () => onMove(j, null) }] as MenuItem[])),
  ];
  return (
    <div className={cls("dp-st", leaving && "is-leaving", !r.ready && "has-why")} role="row">
      <span className="dp-st-n" role="cell">
        {n}
      </span>
      <span className="dp-st-job" role="cell">
        <JobLink job={j} />
        <small>{c?.short}</small>
      </span>
      <span className="dp-st-to" role="cell">
        <b>{j.delivery.name}</b>
        <small>
          {j.delivery.town}
          {j.window ? ", " + j.window : ""}
        </small>
      </span>
      <span className="dp-st-load" role="cell">
        <b>{j.pallets} pal</b>
        <small>{j.weightKg == null ? "kg missing" : kg(j.weightKg)}</small>
      </span>
      <span className="dp-st-docs">
        {j.docs.required ? (
          <>
            <span role="cell">
              <Tick done={j.docs.original} warn={!j.docs.original} label="Original received" />
            </span>
            <span role="cell">
              <Tick done={j.docs.customerCopy} label="Customer copy" />
            </span>
            <span role="cell">
              {j.docs.copies >= 2 ? <Tick done={j.docs.returnCopy} label="Return POD copy" /> : (
                <span className="dp-na">
                  <em className="dp-tick-l">Return POD copy: </em>Not needed
                </span>
              )}
            </span>
            <span role="cell" className="dp-st-print">
              <PrintChip state={j.docs.print} />
            </span>
          </>
        ) : (
          <span role="cell" className="dp-st-nodoc">
            No customer docket needed
          </span>
        )}
      </span>
      <span className="dp-st-ready" role="cell">
        {r.ready ? (
          <Chip tone="ok" dot>
            Ready
          </Chip>
        ) : (
          <Chip tone="warn" dot>
            Not ready
          </Chip>
        )}
      </span>
      <span className="dp-st-menu" role="cell">
        <RunMenu
          label={"Actions for " + j.ref}
          items={items}
          trigger={(open, toggle) => (
            <button type="button" className={cls("ui-icon-btn", "dp-dots", open && "is-open")} aria-label={"Actions for " + j.ref} aria-expanded={open} onClick={toggle}>
              <Dots />
            </button>
          )}
        />
      </span>
      {!r.ready && <p className="dp-st-why">{r.reasons.join(". ")}.</p>}
    </div>
  );
}
