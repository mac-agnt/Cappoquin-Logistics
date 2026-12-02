/* One archive box as Total Recall holds it: barcode, where it lives, retention, the status
   stepper and its chain of custody. Shared by Requests (inline) and Boxes (in a drawer).
   Styles in src/styles/ops-storage.css (prefix st-). Read only; the next-step button is passed in. */

import type { CSSProperties, ReactNode } from "react";
import { Chip, type Tone } from "../../../../components/ui";
import { fmtLong, fmtStamp } from "../../../../ops/time";
import type { Box, BoxStatus, OpsState, StoreRequest } from "../../../../ops/types";
import { Facts, custOf } from "../kit";

export const cls = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/* ── labels ───────────────────────────────────────────────────────────── */

export const BOX_STEPS: BoxStatus[] = ["stored", "requested", "retrieved", "dispatched", "returned"];

export const BOX_STATUS: Record<BoxStatus, [Tone, string]> = {
  stored: ["neutral", "Stored"],
  requested: ["warn", "Requested"],
  retrieved: ["accent", "Retrieved"],
  dispatched: ["info", "Dispatched"],
  returned: ["ok", "Returned"],
};

export const BoxChip = ({ status }: { status: BoxStatus }) => (
  <Chip tone={BOX_STATUS[status][0]} dot>
    {BOX_STATUS[status][1]}
  </Chip>
);

/** The button label for advanceBox from each status. */
export const NEXT_LABEL: Partial<Record<BoxStatus, string>> = {
  requested: "Mark retrieved",
  retrieved: "Mark dispatched",
  dispatched: "Mark returned",
  returned: "Put back on the shelf",
};
export const NEXT_DONE: Partial<Record<BoxStatus, string>> = {
  requested: "retrieved",
  retrieved: "dispatched",
  dispatched: "returned",
  returned: "put back on the shelf",
};

export const KIND_LABEL: Record<StoreRequest["kind"], string> = {
  retrieval: "Retrieval",
  collection: "Collection",
  return: "Return",
  intake: "Intake",
};

export const REQ_STATE: Record<StoreRequest["state"], [Tone, string]> = {
  open: ["warn", "Open"],
  assigned: ["info", "Assigned"],
  "in-progress": ["accent", "In progress"],
  done: ["ok", "Done"],
};

export const ReqStateChip = ({ r }: { r: StoreRequest }) => (
  <Chip tone={REQ_STATE[r.state][0]} dot>
    {REQ_STATE[r.state][1]}
  </Chip>
);

export const locText = (b: Box) => [b.location.store, b.location.aisle, b.location.bay, b.location.level].join(", ");

export const plural = (n: number, one: string, many = one + "s") => n + " " + (n === 1 ? one : many);

/* ── barcode ──────────────────────────────────────────────────────────── */

function seedOf(v: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619) >>> 0;
  return h;
}
function rand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bars for a value: a start guard, one 11-module symbol per character, a stop guard.
    Deterministic, so the same box always draws the same barcode. Illustrative, not scannable. */
function barsFor(value: string) {
  const r = rand(seedOf(value));
  const widths: number[] = [2, 1, 1, 2, 3, 2];
  for (let i = 0; i < value.length; i++) {
    const sym = [1, 1, 1, 1, 1, 1];
    let extra = 5;
    while (extra > 0) {
      const k = Math.floor(r() * 6);
      if (sym[k] < 4) {
        sym[k]++;
        extra--;
      }
    }
    widths.push(...sym);
  }
  widths.push(2, 3, 3, 1, 1, 1, 2);
  const quiet = 8;
  const bars: { x: number; w: number }[] = [];
  let x = quiet;
  widths.forEach((w, i) => {
    if (i % 2 === 0) bars.push({ x, w });
    x += w;
  });
  return { bars, total: x + quiet };
}

export function Barcode({ value, height = 46 }: { value: string; height?: number }) {
  const { bars, total } = barsFor(value);
  return (
    <figure className="st-barcode" aria-label={"Barcode " + value}>
      <svg viewBox={"0 0 " + total + " 40"} preserveAspectRatio="none" style={{ height }} shapeRendering="crispEdges" aria-hidden="true">
        {bars.map((b, i) => (
          <rect key={i} x={b.x} y={0} width={b.w} height={40} />
        ))}
      </svg>
      <figcaption>{value}</figcaption>
    </figure>
  );
}

/* ── status stepper ───────────────────────────────────────────────────── */

export function BoxSteps({ status }: { status: BoxStatus }) {
  const at = BOX_STEPS.indexOf(status);
  return (
    <ol className="st-steps" style={{ "--n": BOX_STEPS.length } as CSSProperties} aria-label="Box status">
      <span className="st-steps-track" aria-hidden="true">
        <i style={{ transform: "scaleX(" + at / (BOX_STEPS.length - 1) + ")" }} />
      </span>
      {BOX_STEPS.map((st, i) => (
        <li key={st} className={cls(i < at && "is-done", i === at && "is-now")} aria-current={i === at ? "step" : undefined}>
          <span className="st-steps-dot" aria-hidden="true" />
          {BOX_STATUS[st][1]}
        </li>
      ))}
    </ol>
  );
}

/* ── custody ──────────────────────────────────────────────────────────── */

export function Custody({ box }: { box: Box }) {
  const list = box.custody.slice().reverse();
  return (
    <ol className="st-custody" aria-label={"Chain of custody for " + box.id}>
      {list.map((c, i) => (
        <li key={box.custody.length - i} className={cls(i === 0 && "is-latest")}>
          <span className="st-custody-dot" aria-hidden="true" />
          <div>
            <b>{c.event}</b>
            <small>
              {c.by} · {c.where}
            </small>
          </div>
          <time>{fmtStamp(c.at)}</time>
        </li>
      ))}
    </ol>
  );
}

/* ── the box ──────────────────────────────────────────────────────────── */

export function BoxDetail({ s, box, action, compact }: { s: OpsState; box: Box; action?: ReactNode; compact?: boolean }) {
  const c = custOf(s, box.customerId);
  return (
    <div className={cls("st-box", compact && "is-compact")}>
      <div className="st-box-head">
        <div className="st-box-title">
          <b>{box.id}</b>
          <span>{box.desc}</span>
          <div className="st-box-chips">
            <BoxChip status={box.status} />
            <Chip>{box.dept}</Chip>
          </div>
        </div>
        <Barcode value={box.barcode} />
      </div>
      <BoxSteps status={box.status} />
      {action}
      <Facts
        rows={[
          ["Customer", c?.name],
          ["Description", box.desc],
          ["Location", <span className="st-loc">{locText(box)}</span>],
          ["Received", fmtLong(box.receivedOn)],
          ["Retention", box.retention],
        ]}
      />
      <h3 className="st-h">
        Chain of custody <small>{plural(box.custody.length, "event")}, newest first</small>
      </h3>
      <Custody box={box} />
    </div>
  );
}
