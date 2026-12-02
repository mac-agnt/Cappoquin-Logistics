/* Small shared parts for the Dispatch page: the pack status of a run, the run picker menu, the
   driver menu, load bars and checklist ticks. Styles in src/styles/ops-dispatch.css (prefix dp-). */

import type { ReactNode } from "react";
import { Menu, type MenuItem } from "../../../../components/ui";
import { routeLoad, type RouteLoad } from "../../../../ops/derive";
import { kg, num } from "../../../../ops/time";
import type { Job, OpsState, PrintState, Route } from "../../../../ops/types";

export const cls = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/** A run's load, worked out once per store state (menus ask for every run on every row). */
const loadCache = new WeakMap<OpsState, Map<string, RouteLoad>>();
export function loadOf(s: OpsState, r: Route): RouteLoad {
  let m = loadCache.get(s);
  if (!m) {
    m = new Map();
    loadCache.set(s, m);
  }
  let l = m.get(r.id);
  if (!l) {
    l = routeLoad(r, s);
    m.set(r.id, l);
  }
  return l;
}

/* ── the pack of a run ────────────────────────────────────────────────── */

export interface PackInfo {
  state: PrintState;
  docketJobs: Job[];
  /** Original received, copies not prepared yet (a stop added after the pack, or no pack). */
  toPrepare: Job[];
  /** Original not received: nothing to copy. */
  missing: Job[];
  /** Copies prepared but not confirmed printed. */
  notPrinted: Job[];
  /** The pack exists but no longer covers every stop. */
  stale: boolean;
  /** Docket copies the pack holds right now. */
  copies: number;
}

export function packInfo(l: RouteLoad): PackInfo {
  const docketJobs = l.jobs.filter((j) => j.docs.required);
  const toPrepare = docketJobs.filter((j) => j.docs.original && !j.docs.customerCopy);
  const missing = docketJobs.filter((j) => !j.docs.original);
  const notPrinted = docketJobs.filter((j) => j.docs.original && j.docs.customerCopy && j.docs.print !== "printed");
  const state = l.route.pack;
  const stale = state !== "none" && (toPrepare.length > 0 || (state === "printed" && notPrinted.length > 0));
  const copies = docketJobs.filter((j) => j.docs.original && j.docs.customerCopy).reduce((t, j) => t + copiesOf(j), 0);
  return { state, docketJobs, toPrepare, missing, notPrinted, stale, copies };
}

/** Paper copies a job's docket needs: the customer copy, plus the return POD copy when two are asked for. */
export const copiesOf = (j: Job) => (j.docs.required ? (j.docs.copies >= 2 ? 2 : 1) : 0);

export const canRelease = (l: RouteLoad) => !l.route.released && l.jobs.length > 0 && l.ready === l.jobs.length;

export const plural = (n: number, one: string, many = one + "s") => num(n) + " " + (n === 1 ? one : many);

/* ── load bars ────────────────────────────────────────────────────────── */

/** A thin bar for pallets or weight against the vehicle spec. Arithmetic only, not a capacity check. */
export function LoadBar({ label, used, cap, unit }: { label: string; used: number; cap: number; unit: "pallets" | "kg" }) {
  const pct = cap ? used / cap : 0;
  const tone = pct > 1 ? "is-over" : pct >= 0.9 ? "is-full" : "";
  const text = unit === "kg" ? num(used) + " / " + kg(cap) : num(used) + " / " + num(cap);
  return (
    <div className={cls("dp-load", tone)}>
      <span className="dp-load-l">{label}</span>
      <span className="dp-load-track" aria-hidden="true">
        <i style={{ transform: "scaleX(" + Math.min(1, pct) + ")" }} />
      </span>
      <span className="dp-load-v">{text}</span>
    </div>
  );
}

/* ── checklist tick ───────────────────────────────────────────────────── */

export function Tick({ done, label, warn }: { done: boolean; label: string; warn?: boolean }) {
  return (
    <span className={cls("dp-tick", done ? "is-done" : warn ? "is-warn" : "is-todo")} title={label + (done ? ": done" : ": not yet")}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {done ? <path d="m5 12.5 4.5 4.5L19 7.5" /> : warn ? <path d="M12 7v6 M12 17h.01" /> : <path d="M7 12h10" />}
      </svg>
      <em className="dp-tick-l">
        {label}
        <span className="dp-sr">{done ? ": done" : ": not yet"}</span>
      </em>
    </span>
  );
}

/* ── menus ────────────────────────────────────────────────────────────── */

const Chevron = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);
export const Dots = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="5" cy="12" r="1.7" />
    <circle cx="12" cy="12" r="1.7" />
    <circle cx="19" cy="12" r="1.7" />
  </svg>
);

/** Runs a job could go on: same day, not released, the job's own area first. */
export function runOptions(s: OpsState, job: Job, exclude?: string): RouteLoad[] {
  return s.routes
    .filter((r) => r.date === job.date && !r.released && r.id !== exclude)
    .map((r) => loadOf(s, r))
    .sort((a, b) => Number(b.route.region === job.region) - Number(a.route.region === job.region) || a.route.code.localeCompare(b.route.code));
}

const runLabel = (l: RouteLoad, job: Job) =>
  l.route.code + " " + l.route.name + ", " + (l.pallets + job.pallets) + " of " + l.palletCap + " pallets after";

/** Menu items for every run a job can be put on, with a divider after the job's own area. */
export function runItems(s: OpsState, job: Job, onPick: (r: Route) => void, exclude?: string): MenuItem[] {
  const opts = runOptions(s, job, exclude);
  const local = opts.filter((l) => l.route.region === job.region);
  const other = opts.filter((l) => l.route.region !== job.region);
  const item = (l: RouteLoad): MenuItem => ({ label: runLabel(l, job), onSelect: () => onPick(l.route) });
  return [...local.map(item), ...(local.length && other.length ? (["divider"] as MenuItem[]) : []), ...other.map(item)];
}

/** A menu trigger wrapped so long run lists scroll inside the menu. */
export function RunMenu({ items, label, trigger, align = "end" }: {
  items: MenuItem[];
  label: string;
  trigger: (open: boolean, toggle: () => void) => ReactNode;
  align?: "start" | "end";
}) {
  return (
    <span className="dp-runmenu">
      <Menu label={label} align={align} items={items} trigger={trigger} />
    </span>
  );
}

/** Drivers free tomorrow: not already on another run that day. */
export function freeDrivers(s: OpsState, route: Route) {
  const busy = new Set(s.routes.filter((r) => r.date === route.date && r.driverId && r.id !== route.id).map((r) => r.driverId));
  return s.drivers.filter((d) => !busy.has(d.id)).sort((a, b) => a.name.localeCompare(b.name));
}

export function DriverMenu({ s, route, onPick, size = "sm", label = "Assign driver" }: {
  s: OpsState;
  route: Route;
  onPick: (driverId: string, name: string) => void;
  size?: "sm" | "md";
  label?: string;
}) {
  const free = freeDrivers(s, route);
  const items: MenuItem[] = free.length
    ? free.map((d) => ({ label: d.name, onSelect: () => onPick(d.id, d.name) }))
    : [{ label: "Every driver is on a run tomorrow", onSelect: () => {} }];
  return (
    <RunMenu
      label={"Drivers free for " + route.code}
      items={items}
      align="start"
      trigger={(open, toggle) => (
        <button type="button" className={cls("ui-btn", size === "sm" && "is-sm", open && "is-on")} aria-expanded={open} onClick={(e) => { e.stopPropagation(); toggle(); }}>
          {label}
          <Chevron />
        </button>
      )}
    />
  );
}

export { Chevron };
