/* Shared labels, tones and small cells for the Warehousing page. Styles in
   src/styles/ops-warehouse.css (prefix wh-). Everything reads the ops store; Navitas and
   Total Recall are the systems of record and nothing here writes stock. */

import { Chip, type Tone } from "../../../../components/ui";
import { dayDiff, fmtLong, num } from "../../../../ops/time";
import type { Movement, OpsState, Stock, WhException, WhOrder } from "../../../../ops/types";

export const cls = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/* ── orders ───────────────────────────────────────────────────────────── */

const IN_STATUS: Partial<Record<WhOrder["status"], [Tone, string]>> = {
  scheduled: ["neutral", "Expected"],
  arrived: ["info", "Arrived"],
  receiving: ["accent", "Receiving"],
  received: ["ok", "Received"],
};
const OUT_STATUS: Partial<Record<WhOrder["status"], [Tone, string]>> = {
  scheduled: ["neutral", "To pick"],
  picking: ["accent", "Picking"],
  packed: ["info", "Packed"],
  loaded: ["ok", "Loaded"],
  dispatched: ["ok", "Dispatched"],
};

export function orderStatus(o: WhOrder): [Tone, string] {
  return (o.kind === "in" ? IN_STATUS[o.status] : OUT_STATUS[o.status]) || ["neutral", o.status];
}

export const OrderChip = ({ o }: { o: WhOrder }) => {
  const [tone, label] = orderStatus(o);
  return (
    <Chip tone={tone} dot>
      {label}
    </Chip>
  );
};

export const IN_STEPS: WhOrder["status"][] = ["scheduled", "arrived", "receiving", "received"];
export const OUT_STEPS: WhOrder["status"][] = ["scheduled", "picking", "packed", "loaded", "dispatched"];

/** Loaded or already on the road. */
export const isLoaded = (o: WhOrder) => o.status === "loaded" || o.status === "dispatched";

/* ── stock ────────────────────────────────────────────────────────────── */

export const STOCK_STATE: Record<Stock["state"], [Tone, string]> = {
  stored: ["neutral", "Stored"],
  allocated: ["info", "Allocated"],
  picked: ["accent", "Picked"],
  hold: ["warn", "On hold"],
};

export const StockChip = ({ state }: { state: Stock["state"] }) => (
  <Chip tone={STOCK_STATE[state][0]} dot>
    {STOCK_STATE[state][1]}
  </Chip>
);

export const EXPIRY_SOON = 30;
/** Expires within the next 30 days (already past expiry is shown, but is not "soon"). */
export const expiresSoon = (p: Stock) => !!p.expiry && dayDiff(p.expiry) >= 0 && dayDiff(p.expiry) < EXPIRY_SOON;

/** The expiry date, with a warning chip when it is under 30 days away. */
export function ExpiryCell({ expiry }: { expiry?: string }) {
  if (!expiry) return <span className="wh-faint">No expiry</span>;
  const days = dayDiff(expiry);
  if (days < 0)
    return (
      <span title={fmtLong(expiry)}>
        <Chip tone="bad">Past expiry</Chip>
      </span>
    );
  if (days < EXPIRY_SOON)
    return (
      <span title={"Expires " + fmtLong(expiry)}>
        <Chip tone="warn">{days === 0 ? "Today" : days === 1 ? "1 day" : days + " days"}</Chip>
      </span>
    );
  return <span className="wh-date">{fmtLong(expiry)}</span>;
}

export const qtyText = (p: Pick<Stock, "qty" | "unit">) => num(p.qty) + " " + p.unit;

/* ── exceptions ───────────────────────────────────────────────────────── */

export const EX_KIND: Record<WhException["kind"], string> = {
  temperature: "Temperature",
  short: "Short delivery",
  damage: "Damaged pallet",
  expiry: "Expiry",
  location: "Location mismatch",
};

export const SEVERITY: Record<WhException["severity"], [Tone, string]> = {
  high: ["bad", "High"],
  medium: ["warn", "Medium"],
  low: ["neutral", "Low"],
};

export function exState(x: WhException): [Tone, string] {
  if (x.state === "resolved") return ["ok", "Resolved"];
  if (x.state === "assigned") return ["info", "Assigned"];
  return ["warn", "Open"];
}

export const ExStateChip = ({ x }: { x: WhException }) => {
  const [tone, label] = exState(x);
  return (
    <Chip tone={tone} dot>
      {label}
    </Chip>
  );
};

const SEV_RANK = { high: 0, medium: 1, low: 2 } as const;
/** Unresolved first, the most severe first, then the oldest. Assigning keeps a row in place. */
export const sortExceptions = (list: WhException[]) =>
  list
    .slice()
    .sort((a, b) => Number(a.state === "resolved") - Number(b.state === "resolved") || SEV_RANK[a.severity] - SEV_RANK[b.severity] || a.raisedAt.localeCompare(b.raisedAt));

/* ── movements ────────────────────────────────────────────────────────── */

export const MOVE_LABEL: Record<Movement["type"], string> = {
  receipt: "Received",
  putaway: "Put away",
  pick: "Picked",
  move: "Moved",
  dispatch: "Dispatched",
  hold: "Put on hold",
};

export const moveText = (m: Movement) =>
  MOVE_LABEL[m.type] + (m.from ? " from " + m.from : "") + (m.to ? " to " + m.to : "");

/* ── people and lookups ───────────────────────────────────────────────── */

export const warehouseStaff = (s: OpsState) => s.staff.filter((p) => p.team === "warehouse");

export const custShort = (s: OpsState, id: string) => s.customers.find((c) => c.id === id)?.short || id;

/** What a whFocus id points at, so a deep link opens the right thing. */
export function focusKind(s: OpsState, id: string | null): "exception" | "order" | "pallet" | null {
  if (!id) return null;
  if (s.whExceptions.some((x) => x.id === id)) return "exception";
  if (s.orders.some((o) => o.id === id)) return "order";
  if (s.stock.some((p) => p.palletId === id)) return "pallet";
  return null;
}

/** A small chevron for menu triggers. */
export const Caret = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);
