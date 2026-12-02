/* Dispatch: the planner for tomorrow's runs. Jobs not on a run sit on the left with a suggested
   run (same area first, then the run with the most room; Thomas or Dermot decides). Runs are
   cards with pallet and weight bars from the vehicle spec, the driver and the pack state. A run
   opens in a drawer with its stops, the docket checklist and the dispatch pack. Everything reads
   the ops store and derive(), so counts agree with Home, Transport and Helios. */

import { useMemo, useState, type CSSProperties, type MouseEvent } from "react";
import { Btn, Card, Check, Chip, Empty, Menu, PageHead, SearchField, SectionHead, Seg, type MenuItem } from "../../../components/ui";
import { useOps, setUi, assignJob, assignDriver, preparePack, requestPrint } from "../../../ops/store";
import { derive, searchJobs, suggestRoute, type RouteLoad } from "../../../ops/derive";
import { fmtAgo, fmtWeekday, kg, num } from "../../../ops/time";
import { usePersist } from "../../../components/usePersist";
import type { Job, OpsState, Region, Route } from "../../../ops/types";
import { JobDrawer, JobLink, PrintChip, SimNote, Toaster, custOf, toast } from "./kit";
import { RouteDrawer } from "./dispatch/RouteDrawer";
import { Chevron, DriverMenu, Dots, LoadBar, RunMenu, canRelease, cls, loadOf, packInfo, plural, runItems } from "./dispatch/parts";
import "../../../styles/ops-dispatch.css";

type View = "routes" | "jobs";
type PackFilter = "all" | "none" | "prepared" | "requested" | "printed";
type JobFilter = "all" | "notready" | "unallocated" | "ready";

export default function Dispatch() {
  const s = useOps();
  const d = derive(s);
  const tr = d.transport;
  const loads = d.routes.tomorrow;
  const [view, setView] = usePersist<View>("ops.dispatch.view", "routes");
  const [leaving, setLeaving] = useState<string[]>([]);
  const [flash, setFlash] = useState<{ id: string; n: number } | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  const assign = (job: Job, route: Route) => {
    const before = loadOf(s, route);
    setLeaving((x) => x.concat(job.id));
    window.setTimeout(() => {
      assignJob(job.id, route.id);
      setLeaving((x) => x.filter((id) => id !== job.id));
      setFlash((f) => ({ id: route.id, n: (f?.n || 0) + 1 }));
      const p = before.pallets + job.pallets;
      const w = before.kg + (job.weightKg || 0);
      const over = p > before.palletCap || w > before.kgCap;
      toast(
        job.ref + " assigned to " + route.code,
        num(p) + " of " + num(before.palletCap) + " pallets, " + kg(w) + " of " + kg(before.kgCap) + "." + (over ? " Over the vehicle spec on paper." : "") + " Eureka plan update simulated.",
      );
    }, 190);
  };

  const holds = [...tr.reasonCounts.entries()].sort((a, b) => b[1] - a[1]);
  const sub = (
    <>
      Tomorrow, {fmtWeekday(d.tomorrow)}: {plural(tr.tomorrowJobs.length, "job")}, {num(tr.readyJobs.length)} ready, {num(tr.unallocated.length)} not on a run.{" "}
      {plural(loads.length, "run")}, {num(d.routes.noDriver.length)} without a driver.
    </>
  );

  return (
    <div className="ui-page is-wide dp-page">
      <PageHead title="Dispatch" sub={sub}>
        <Seg
          label="Dispatch view"
          value={view}
          onPick={(id) => setView(id as View)}
          items={[
            { id: "routes", label: "Routes", count: loads.length },
            { id: "jobs", label: "Jobs", count: tr.tomorrowJobs.length },
          ]}
        />
        {holds.length > 0 && (
          <p className="dp-holds">
            <span>Holding jobs back:</span>
            {holds.slice(0, 5).map(([r, n]) => (
              <span key={r} className="dp-hold">
                <b>{num(n)}</b> {r === "Run has no driver" ? "on a run with no driver" : r.toLowerCase()}
              </span>
            ))}
          </p>
        )}
      </PageHead>

      {view === "routes" ? (
        <div className="dp-layout">
          <Unallocated s={s} jobs={tr.unallocated} leaving={leaving} onAssign={assign} onHint={setHint} />
          <Runs s={s} loads={loads} flash={flash} hint={hint} />
        </div>
      ) : (
        <JobsTable s={s} />
      )}

      {s.ui.dispatchRoute && <RouteDrawer s={s} routeId={s.ui.dispatchRoute} />}
      <JobDrawer />
      <Toaster />
    </div>
  );
}

/* ── jobs not on a run ────────────────────────────────────────────────── */

const UA_LIMIT = 12;

function Unallocated({ s, jobs, leaving, onAssign, onHint }: {
  s: OpsState;
  jobs: Job[];
  leaving: string[];
  onAssign: (j: Job, r: Route) => void;
  onHint: (routeId: string | null) => void;
}) {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState<Region | "all">("all");
  const [all, setAll] = useState(false);
  const regions = useMemo(() => {
    const m = new Map<Region, number>();
    for (const j of jobs) m.set(j.region, (m.get(j.region) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [jobs]);
  const list = searchJobs(s, q, jobs)
    .filter((j) => region === "all" || j.region === region)
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  const pallets = jobs.reduce((t, j) => t + j.pallets, 0);
  const regionItems: MenuItem[] = [
    { label: "All regions (" + jobs.length + ")", onSelect: () => setRegion("all") },
    "divider",
    ...regions.map(([r, n]) => ({ label: r + " (" + n + ")", onSelect: () => setRegion(r) })),
  ];

  return (
    <Card pad={false} className="dp-side" title="Not on a run" meta={plural(jobs.length, "job") + " for tomorrow, " + plural(pallets, "pallet")}>
      <div className="dp-side-tools">
        <SearchField value={q} onChange={setQ} placeholder="Ref, customer or town" />
        <Menu
          label="Filter by region"
          align="end"
          items={regionItems}
          trigger={(open, toggle) => (
            <button type="button" className={cls("ui-btn", "is-sm", (open || region !== "all") && "is-on")} aria-expanded={open} onClick={toggle}>
              {region === "all" ? "Region" : region}
              <Chevron />
            </button>
          )}
        />
      </div>
      {list.length === 0 ? (
        <Empty
          title={jobs.length ? "No job matches" : "Every job is on a run"}
          sub={jobs.length ? "Try another reference, customer or town." : "Approved jobs for tomorrow land here until they are assigned."}
          action={jobs.length && (q || region !== "all") ? <Btn size="sm" onClick={() => { setQ(""); setRegion("all"); }}>Clear filters</Btn> : undefined}
        />
      ) : (
        <ul className="dp-ua-list">
          {(all ? list : list.slice(0, UA_LIMIT)).map((j) => (
            <UaRow key={j.id + ":" + j.ref} s={s} j={j} leaving={leaving.includes(j.id)} onAssign={onAssign} onHint={onHint} />
          ))}
        </ul>
      )}
      {list.length > UA_LIMIT && (
        <div className="dp-ua-more">
          <span>
            Showing {num(all ? list.length : UA_LIMIT)} of {num(list.length)}, newest first
          </span>
          <Btn size="sm" variant="ghost" onClick={() => setAll(!all)}>
            {all ? "Show fewer" : "Show all " + num(list.length)}
          </Btn>
        </div>
      )}
    </Card>
  );
}

function UaRow({ s, j, leaving, onAssign, onHint }: { s: OpsState; j: Job; leaving: boolean; onAssign: (j: Job, r: Route) => void; onHint: (id: string | null) => void }) {
  const c = custOf(s, j.customerId);
  const sug = suggestRoute(j, s);
  const items: MenuItem[] = [{ label: "Open job", onSelect: () => setUi({ jobId: j.id }) }, "divider", ...runItems(s, j, (r) => onAssign(j, r))];
  const docket = !j.docs.required
    ? { tone: "", text: "No docket needed" }
    : !j.docs.original
      ? { tone: "is-warn", text: "Customer docket not received" }
      : { tone: "", text: j.docs.copies >= 2 ? "Docket: customer and return copy" : "Docket: customer copy" };
  return (
    <li
      className={cls("dp-ua", leaving && "is-leaving")}
      onMouseEnter={() => onHint(sug?.route.id || null)}
      onMouseLeave={() => onHint(null)}
      onFocus={() => onHint(sug?.route.id || null)}
      onBlur={() => onHint(null)}
    >
      <div className="dp-ua-top">
        <JobLink job={j} />
        <span className="dp-ua-cust">{c?.short}</span>
        <span className="dp-ua-age" title="Received">
          {fmtAgo(j.receivedAt)}
        </span>
      </div>
      <div className="dp-ua-meta">
        <span>
          {j.delivery.town}, {j.region}
        </span>
        <span className="dp-ua-num">
          {plural(j.pallets, "pallet")}, {j.weightKg == null ? <em className="is-warn">weight missing</em> : kg(j.weightKg)}
        </span>
      </div>
      <div className={cls("dp-ua-doc", docket.tone)}>{docket.text}</div>
      <div className="dp-ua-sug">
        <p>
          {sug ? (
            <>
              <b>Suggested {sug.route.code}.</b> {sug.why}.
            </>
          ) : (
            <>No {j.region} run has room for {plural(j.pallets, "pallet")}. Pick a run by hand.</>
          )}
        </p>
        <div className="dp-ua-acts">
          {sug && (
            <Btn size="sm" variant="primary" onClick={() => onAssign(j, sug.route)}>
              Assign to {sug.route.code}
            </Btn>
          )}
          <RunMenu
            label={"Runs for " + j.ref}
            items={items}
            trigger={(open, toggle) =>
              sug ? (
                <button type="button" className={cls("ui-icon-btn", "dp-dots", open && "is-open")} aria-label={"Pick another run for " + j.ref} aria-expanded={open} onClick={toggle}>
                  <Dots />
                </button>
              ) : (
                <button type="button" className={cls("ui-btn", "is-sm", "is-primary")} aria-expanded={open} onClick={toggle}>
                  Choose a run
                  <Chevron />
                </button>
              )
            }
          />
        </div>
      </div>
    </li>
  );
}

/* ── tomorrow's runs ──────────────────────────────────────────────────── */

function Runs({ s, loads, flash, hint }: { s: OpsState; loads: RouteLoad[]; flash: { id: string; n: number } | null; hint: string | null }) {
  const [filter, setFilter] = useState<PackFilter>("all");
  const [sel, setSel] = useState<string[]>([]);
  const count = (f: PackFilter) => loads.filter((l) => f === "all" || l.route.pack === f).length;
  const shown = loads.filter((l) => filter === "all" || l.route.pack === filter);
  const selectable = shown.filter((l) => !l.route.released);
  const picked = loads.filter((l) => sel.includes(l.route.id));
  const toPrepare = picked.filter((l) => !l.route.released);
  const toQueue = picked.filter((l) => !l.route.released && l.route.pack === "prepared" && !packInfo(l).stale);
  const allOn = selectable.length > 0 && selectable.every((l) => sel.includes(l.route.id));
  const someOn = selectable.some((l) => sel.includes(l.route.id));

  const toggle = (id: string, on: boolean) => setSel((x) => (on ? x.concat(id) : x.filter((y) => y !== id)));
  const prepareAll = () => {
    toPrepare.forEach((l) => preparePack(l.route.id));
    const copies = toPrepare.reduce((t, l) => t + l.jobs.filter((j) => j.docs.required && j.docs.original).reduce((u, j) => u + (j.docs.copies >= 2 ? 2 : 1), 0), 0);
    toast(plural(toPrepare.length, "pack") + " prepared", toPrepare.map((l) => l.route.code).join(", ") + ": manifests and " + plural(copies, "docket copy", "docket copies") + ". Not printed yet.");
  };
  const queueAll = () => {
    toQueue.forEach((l) => requestPrint(l.route.id));
    toast(plural(toQueue.length, "pack") + " sent to the print queue", "Print queue simulated, nothing printed yet. Confirm each run once its pack is in the tray.");
  };

  return (
    <section className="dp-main" aria-label="Tomorrow's runs">
      <SectionHead
        title="Tomorrow's runs"
        meta={num(loads.filter((l) => l.route.pack === "printed").length) + " packs confirmed printed, " + num(loads.filter((l) => l.route.released).length) + " released"}
      />
      <div className="dp-runbar">
        <Check
          checked={allOn}
          mixed={!allOn && someOn}
          label="Select every run shown"
          onChange={(on) => setSel(on ? [...new Set(sel.concat(selectable.map((l) => l.route.id)))] : sel.filter((id) => !selectable.some((l) => l.route.id === id)))}
        />
        <Seg
          size="sm"
          label="Filter runs by pack"
          value={filter}
          onPick={(id) => setFilter(id as PackFilter)}
          items={[
            { id: "all", label: "All", count: count("all") },
            { id: "none", label: "No pack", count: count("none") },
            { id: "prepared", label: "Prepared", count: count("prepared") },
            { id: "requested", label: "Print requested", count: count("requested") },
            { id: "printed", label: "Printed", count: count("printed") },
          ]}
        />
        <span className="ui-spacer" />
        {picked.length > 0 && (
          <div className="ui-bulk dp-bulk">
            <span>{picked.length} selected</span>
            <Btn size="sm" onClick={prepareAll} disabled={!toPrepare.length}>
              Prepare packs
            </Btn>
            <Btn size="sm" onClick={queueAll} disabled={!toQueue.length}>
              Send {toQueue.length} to print queue
            </Btn>
            <Btn size="sm" aria-label="Clear selection" onClick={() => setSel([])}>
              Clear
            </Btn>
          </div>
        )}
      </div>
      <SimNote>Capacity is pallet and weight arithmetic from each vehicle's spec. It is not route optimisation, capacity validation or GPS tracking.</SimNote>
      {shown.length === 0 ? (
        <Empty title="No run in this state" sub="Pick another pack state above." />
      ) : (
        <div className="dp-runs">
          {shown.map((l, i) => (
            <RunCard
              key={l.route.id}
              s={s}
              l={l}
              i={i}
              selected={sel.includes(l.route.id)}
              onSelect={(on) => toggle(l.route.id, on)}
              flash={flash && flash.id === l.route.id ? flash.n : 0}
              hint={hint === l.route.id}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function RunCard({ s, l, i, selected, onSelect, flash, hint }: { s: OpsState; l: RouteLoad; i: number; selected: boolean; onSelect: (on: boolean) => void; flash: number; hint: boolean }) {
  const r = l.route;
  const p = packInfo(l);
  const open = () => setUi({ dispatchRoute: r.id });
  const onCard = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("button, a, [role=menu]")) return;
    open();
  };
  return (
    <article
      className={cls("dp-card", selected && "is-selected", hint && "is-hint", r.released && "is-released")}
      style={{ "--i": Math.min(i, 12) } as CSSProperties}
      onClick={onCard}
    >
      {flash > 0 && <span key={flash} className="dp-card-flash" aria-hidden="true" />}
      <div className="dp-card-top">
        {!r.released && <Check checked={selected} onChange={onSelect} label={"Select " + r.code} />}
        <button type="button" className="dp-card-title" onClick={open}>
          <b>{r.code}</b>
          <span>{r.name}</span>
        </button>
        {r.released ? (
          <Chip tone="ok" dot>
            Released
          </Chip>
        ) : p.stale ? (
          <Chip tone="warn" dot>
            Pack out of date
          </Chip>
        ) : (
          <PrintChip state={r.pack} />
        )}
      </div>
      <div className="dp-card-veh">
        <span>{l.vehicle?.kind}</span>
        <span className="dp-reg">{l.vehicle?.reg}</span>
        <span>Departs {r.depart}</span>
      </div>
      <div className="dp-card-driver">
        {l.driver ? (
          <span className="dp-driver">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4.5 20a7.5 7.5 0 0 1 15 0" />
            </svg>
            {l.driver}
          </span>
        ) : (
          <>
            <span className="dp-nodriver">No driver</span>
            <DriverMenu
              s={s}
              route={r}
              label="Assign"
              onPick={(id, name) => {
                assignDriver(r.id, id);
                toast(name + " on " + r.code + " tomorrow", "Driver change in Eureka simulated.");
              }}
            />
          </>
        )}
      </div>
      <div className="dp-card-bars">
        <LoadBar label="Pallets" used={l.pallets} cap={l.palletCap} unit="pallets" />
        <LoadBar label="Weight" used={l.kg} cap={l.kgCap} unit="kg" />
      </div>
      <div className="dp-card-foot">
        <span>{plural(l.jobs.length, "stop")}</span>
        <span className={cls(l.jobs.length > 0 && l.ready === l.jobs.length ? "is-ok" : "is-warn")}>
          {l.ready} of {l.jobs.length} ready
        </span>
        <span>{p.docketJobs.length ? plural(l.copies, "docket copy", "docket copies") : "No dockets"}</span>
        {canRelease(l) && <span className="is-ok">Can release</span>}
      </div>
    </article>
  );
}

/* ── compact table of every job tomorrow ──────────────────────────────── */

function JobsTable({ s }: { s: OpsState }) {
  const d = derive(s);
  const tr = d.transport;
  const [filter, setFilter] = useState<JobFilter>("all");
  const [q, setQ] = useState("");
  const [more, setMore] = useState(false);
  const routeOf = (j: Job) => (j.routeId ? s.routes.find((r) => r.id === j.routeId) : undefined);
  const base =
    filter === "notready" ? tr.notReady : filter === "unallocated" ? tr.unallocated : filter === "ready" ? tr.readyJobs : tr.tomorrowJobs;
  const list = searchJobs(s, q, base)
    .slice()
    .sort((a, b) => (routeOf(a)?.code || "ZZZ").localeCompare(routeOf(b)?.code || "ZZZ") || (a.stop || 0) - (b.stop || 0));
  const LIMIT = 60;
  const rows = more ? list : list.slice(0, LIMIT);
  return (
    <Card pad={false} className="dp-jobs">
      <div className="dp-jobs-tools">
        <Seg
          size="sm"
          label="Filter jobs"
          value={filter}
          onPick={(id) => { setFilter(id as JobFilter); setMore(false); }}
          items={[
            { id: "all", label: "All", count: tr.tomorrowJobs.length },
            { id: "notready", label: "Not ready", count: tr.notReady.length },
            { id: "unallocated", label: "Not on a run", count: tr.unallocated.length },
            { id: "ready", label: "Ready", count: tr.readyJobs.length },
          ]}
        />
        <span className="ui-spacer" />
        <SearchField value={q} onChange={setQ} placeholder="Ref, customer, town or job number" />
      </div>
      {list.length === 0 ? (
        <Empty title="No job matches" sub="Try another reference, customer or town." />
      ) : (
        <div className="ui-table dp-jt" style={{ "--cols": "minmax(0,1.25fr) minmax(0,1.15fr) 112px 96px 132px 136px minmax(0,1.5fr)" } as CSSProperties}>
          <div className="ui-tr is-head">
            <span className="ui-td">Job</span>
            <span className="ui-td">Deliver to</span>
            <span className="ui-td is-num">Load</span>
            <span className="ui-td">Run</span>
            <span className="ui-td">Docket</span>
            <span className="ui-td">Print</span>
            <span className="ui-td">Readiness</span>
          </div>
          {rows.map((j) => {
            const c = custOf(s, j.customerId);
            const rt = routeOf(j);
            const rd = tr.ready.get(j.id);
            return (
              <div key={j.id + ":" + j.ref} className="ui-tr is-click" onClick={() => setUi({ jobId: j.id })}>
                <span className="ui-td">
                  <span className="dp-two">
                    <b>{j.ref}</b>
                    <small>{c?.short}</small>
                  </span>
                </span>
                <span className="ui-td">
                  <span className="dp-two">
                    <b>{j.delivery.town}</b>
                    <small>{j.region}</small>
                  </span>
                </span>
                <span className="ui-td is-num">
                  <span className="dp-two is-end">
                    <b>{j.pallets} pal</b>
                    <small>{j.weightKg == null ? "kg missing" : kg(j.weightKg)}</small>
                  </span>
                </span>
                <span className="ui-td">
                  {rt ? (
                    <button
                      type="button"
                      className="op-link"
                      onClick={(e) => {
                        e.stopPropagation();
                        setUi({ dispatchRoute: rt.id });
                      }}
                    >
                      {rt.code}
                    </button>
                  ) : (
                    <span className="dp-muted">Not on a run</span>
                  )}
                </span>
                <span className="ui-td">
                  {!j.docs.required ? (
                    <span className="dp-muted">Not needed</span>
                  ) : !j.docs.original ? (
                    <span className="dp-warn-t">Not received</span>
                  ) : (
                    <span>{j.docs.copies >= 2 ? "2 copies" : "1 copy"}</span>
                  )}
                </span>
                <span className="ui-td">{j.docs.required ? <PrintChip state={j.docs.print} /> : <span className="dp-muted">Not needed</span>}</span>
                <span className="ui-td dp-jt-ready">
                  {rd?.ready ? (
                    <Chip tone="ok" dot>
                      Ready
                    </Chip>
                  ) : (
                    <>
                      <Chip tone="warn" dot>
                        Not ready
                      </Chip>
                      <small title={rd?.reasons.join(". ")}>{rd?.reasons[0]}</small>
                    </>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}
      {list.length > LIMIT && (
        <div className="dp-jobs-more">
          <span>
            Showing {num(rows.length)} of {num(list.length)}
          </span>
          <Btn size="sm" variant="ghost" onClick={() => setMore(!more)}>
            {more ? "Show fewer" : "Show all " + num(list.length)}
          </Btn>
        </div>
      )}
    </Card>
  );
}
