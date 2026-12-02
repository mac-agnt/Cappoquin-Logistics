/* The Warehousing detail sheet. It opens when ui.whFocus names an order (GI-, GO-) or a pallet,
   so a Helios answer or any row can open it. One sheet swaps between an order and a pallet,
   which keeps the slide-in for the first open only. Read only: Navitas holds the stock. */

import type { CSSProperties, ReactNode } from "react";
import { Chip, Drawer } from "../../../../components/ui";
import { useOps, setUi } from "../../../../ops/store";
import { ZONES } from "../../../../ops/seed";
import { fmtDay, fmtLong, fmtStamp, fmtTime, num, ymdOf } from "../../../../ops/time";
import type { Movement, OpsState, Stock, WhOrder } from "../../../../ops/types";
import { Facts, SimNote, SysTag, custOf } from "../kit";
import {
  EX_KIND, ExStateChip, ExpiryCell, IN_STEPS, OUT_STEPS, OrderChip, StockChip, cls, custShort, expiresSoon, isLoaded, moveText, orderStatus, qtyText,
} from "./common";

export function WhDrawer() {
  const s = useOps();
  const id = s.ui.whFocus;
  const order = id ? s.orders.find((o) => o.id === id) : undefined;
  const pallet = !order && id ? s.stock.find((p) => p.palletId === id) : undefined;
  if (!order && !pallet) return null;
  const close = () => setUi({ whFocus: null });
  const sys = (order || pallet)!.system;
  return (
    <Drawer
      open
      onClose={close}
      width={620}
      title={order ? order.ref + " · " + custShort(s, order.customerId) : pallet!.palletId}
      sub={
        order
          ? order.id + " · " + (order.kind === "in" ? "Goods in" : "Goods out") + " · due " + fmtTime(order.due) + " · " + order.carrier
          : pallet!.desc + " · " + custShort(s, pallet!.customerId)
      }
      actions={<SysTag sys={sys} />}
    >
      {order ? <OrderBody s={s} o={order} /> : <PalletBody s={s} p={pallet!} />}
    </Drawer>
  );
}

/* ── order ────────────────────────────────────────────────────────────── */

function OrderBody({ s, o }: { s: OpsState; o: WhOrder }) {
  const c = custOf(s, o.customerId);
  const exceptions = s.whExceptions.filter((x) => x.orderId === o.id);
  const moves = s.movements.filter((m) => m.ref === o.ref);
  const job = o.jobId ? s.jobs.find((j) => j.id === o.jobId) : undefined;
  const route = job?.routeId ? s.routes.find((r) => r.id === job.routeId) : undefined;
  const booked = o.palletIds.length;
  const rows: [ReactNode, ReactNode][] =
    o.kind === "in"
      ? [
          ["Customer", c?.name],
          ["Reference", o.ref],
          ["Carrier", o.carrier],
          ["Due", fmtDay(ymdOf(o.due)) + " " + fmtTime(o.due)],
          ["Pallets expected", num(o.pallets)],
          ["Booked into stock", booked + " of " + o.pallets + (booked < o.pallets && o.status !== "scheduled" ? ", receiving continues" : "")],
          ["Order lines", num(o.lines)],
        ]
      : [
          ["Customer", c?.name],
          ["Reference", o.ref],
          ["Due out", fmtDay(ymdOf(o.due)) + " " + fmtTime(o.due)],
          ["Pallets", num(o.pallets)],
          ["Lines picked", o.picked + " of " + o.lines],
          ["Lines packed", o.packed + " of " + o.lines],
          ["Loaded", isLoaded(o) ? (o.status === "dispatched" ? "Loaded and dispatched" : "Loaded, waiting to leave") : "Not yet"],
          [
            "Transport job",
            job ? (
              <button type="button" className="op-link" onClick={() => setUi({ whFocus: null, jobId: job.id })}>
                {job.ref + ", " + fmtDay(job.date).toLowerCase() + (route ? " on " + route.code : "")}
              </button>
            ) : (
              <span className="wh-faint">{o.status === "dispatched" ? "Left on " + o.carrier.toLowerCase() : "Not linked yet"}</span>
            ),
          ],
        ];
  const steps = o.kind === "in" ? IN_STEPS : OUT_STEPS;
  return (
    <div className="wh-dw">
      <div className="wh-dw-chips">
        <OrderChip o={o} />
        {exceptions.map((x) => (
          <button key={x.id} type="button" className="wh-chip-btn" onClick={() => setUi({ whTab: "exceptions", whFocus: x.id })}>
            <Chip tone={x.state === "resolved" ? "ok" : "warn"}>
              {x.id} · {EX_KIND[x.kind]}
            </Chip>
          </button>
        ))}
      </div>
      <Steps steps={steps} current={o.status} label={(st) => orderStatus({ ...o, status: st })[1]} />
      {o.kind === "out" && (
        <div className="wh-dw-pick">
          <span>Picking</span>
          <span className="wh-meter is-inline" aria-hidden="true">
            <i>
              <b style={{ transform: "scaleX(" + o.picked / Math.max(1, o.lines) + ")" }} />
            </i>
          </span>
          <b className="wh-num">
            {o.picked} of {o.lines} lines
          </b>
        </div>
      )}
      <Facts rows={rows} />
      <h3 className="wh-dw-h">
        Pallets <small>{booked}</small>
      </h3>
      {booked === 0 ? (
        <p className="wh-dw-empty">{o.kind === "in" ? "No pallets booked in yet. Navitas creates them at receipt." : "No pallets allocated yet."}</p>
      ) : (
        <PalletList s={s} ids={o.palletIds} />
      )}
      <h3 className="wh-dw-h">
        Movements <small>{moves.length}</small>
      </h3>
      {moves.length ? <MoveTimeline s={s} moves={moves} showPallet /> : <p className="wh-dw-empty">No movements recorded against {o.ref} yet.</p>}
      <SimNote>
        Read from {o.system === "totalrecall" ? "Total Recall" : "Navitas"} (simulated). Receiving, picking and loading are recorded there; Pulse only reads them
        and raises exceptions.
      </SimNote>
    </div>
  );
}

function PalletList({ s, ids }: { s: OpsState; ids: string[] }) {
  return (
    <div className="wh-mini">
      {ids.map((pid, i) => {
        const p = s.stock.find((x) => x.palletId === pid);
        if (!p)
          return (
            <div key={pid} className="wh-mini-row is-gone" style={{ "--i": Math.min(i, 10) } as CSSProperties}>
              <span className="wh-mono">{pid}</span>
              <span className="wh-faint">Left the warehouse</span>
            </div>
          );
        return (
          <button key={pid} type="button" className="wh-mini-row" style={{ "--i": Math.min(i, 10) } as CSSProperties} onClick={() => setUi({ whFocus: pid })}>
            <span className="wh-mono">{pid}</span>
            <span className="wh-ell">{p.desc}</span>
            <span className="wh-mono wh-dim">{p.location}</span>
            <span className="wh-num">{qtyText(p)}</span>
            <StockChip state={p.state} />
          </button>
        );
      })}
    </div>
  );
}

/* ── pallet ───────────────────────────────────────────────────────────── */

function PalletBody({ s, p }: { s: OpsState; p: Stock }) {
  const c = custOf(s, p.customerId);
  const orders = s.orders.filter((o) => o.palletIds.includes(p.palletId));
  const exceptions = s.whExceptions.filter((x) => x.palletId === p.palletId);
  const moves = s.movements.filter((m) => m.palletId === p.palletId);
  return (
    <div className="wh-dw">
      <div className="wh-dw-chips">
        <StockChip state={p.state} />
        <Chip>{p.zone}</Chip>
        {expiresSoon(p) && <ExpiryCell expiry={p.expiry} />}
      </div>
      <Facts
        rows={[
          ["Pallet ID", <span className="wh-mono">{p.palletId}</span>],
          ["SKU", <span className="wh-mono">{p.sku}</span>],
          ["Description", p.desc],
          ["Customer (owner)", c?.name],
          ["Location", <span className="wh-mono">{p.location}</span>],
          ["Zone", p.zone + ", " + ZONES[p.zone].label.toLowerCase()],
          ["Quantity", qtyText(p)],
          ["Batch", p.batch || "Not batch tracked"],
          ["Expiry", p.expiry ? fmtLong(p.expiry) : "No expiry"],
          ["Received", fmtDay(p.receivedOn)],
          ["System of record", <SysTag sys={p.system} />],
        ]}
      />
      {orders.length > 0 && (
        <>
          <h3 className="wh-dw-h">Orders</h3>
          <div className="wh-mini">
            {orders.map((o) => (
              <button key={o.id} type="button" className="wh-mini-row is-order" onClick={() => setUi({ whFocus: o.id })}>
                <span className="wh-mono">{o.id}</span>
                <span className="wh-ell">
                  {o.ref} · {o.kind === "in" ? "goods in" : "goods out"} · due {fmtTime(o.due)}
                </span>
                <OrderChip o={o} />
              </button>
            ))}
          </div>
        </>
      )}
      {exceptions.length > 0 && (
        <>
          <h3 className="wh-dw-h">Exceptions</h3>
          <div className="wh-mini">
            {exceptions.map((x) => (
              <button key={x.id} type="button" className="wh-mini-row is-order" onClick={() => setUi({ whTab: "exceptions", whFocus: x.id })}>
                <span className="wh-mono">{x.id}</span>
                <span className="wh-ell">{x.title}</span>
                <ExStateChip x={x} />
              </button>
            ))}
          </div>
        </>
      )}
      <h3 className="wh-dw-h">
        Movement history <small>{moves.length}</small>
      </h3>
      {moves.length ? (
        <MoveTimeline s={s} moves={moves} />
      ) : (
        <p className="wh-dw-empty">
          Received {fmtDay(p.receivedOn).toLowerCase()} and stored at {p.location}. No moves recorded since.
        </p>
      )}
      <SimNote>
        Read from {p.system === "totalrecall" ? "Total Recall" : "Navitas"} (simulated). Moves, holds and stock changes are made there; Pulse never edits a pallet.
      </SimNote>
    </div>
  );
}

/* ── parts ────────────────────────────────────────────────────────────── */

function MoveTimeline({ s, moves, showPallet }: { s: OpsState; moves: Movement[]; showPallet?: boolean }) {
  return (
    <ol className="op-timeline wh-moves">
      {moves.map((m) => {
        const p = s.stock.find((x) => x.palletId === m.palletId);
        return (
          <li key={m.id}>
            <time>{fmtStamp(m.at)}</time>
            <span>
              {showPallet && <span className="wh-mono wh-dim">{m.palletId} </span>}
              {moveText(m)}
              {p ? ", " + qtyText({ qty: m.qty, unit: p.unit }) : ", " + num(m.qty)}
              <small>
                {" "}
                · {m.ref} · {m.by}
              </small>
            </span>
            <SysTag sys={m.system} />
          </li>
        );
      })}
    </ol>
  );
}

/** A small step strip: done steps filled, the current one marked. */
export function Steps<T extends string>({ steps, current, label }: { steps: T[]; current: T; label: (s: T) => string }) {
  const at = Math.max(0, steps.indexOf(current));
  return (
    <ol className="wh-steps" style={{ "--n": steps.length } as CSSProperties} aria-label="Progress">
      <span className="wh-steps-track" aria-hidden="true">
        <i style={{ transform: "scaleX(" + at / Math.max(1, steps.length - 1) + ")" }} />
      </span>
      {steps.map((st, i) => (
        <li key={st} className={cls(i < at && "is-done", i === at && "is-now")} aria-current={i === at ? "step" : undefined}>
          <span className="wh-steps-dot" aria-hidden="true" />
          {label(st)}
        </li>
      ))}
    </ol>
  );
}
