/* Warehousing: what Navitas (and, for one customer, Total Recall) says is in the building, what
   is coming in and going out today, and the exceptions a person has to deal with. Pulse reads
   those systems and raises tasks; it never writes stock. Every figure comes from the ops store
   through derive(), so Home, Helios and this page agree. ui.whTab picks the tab and ui.whFocus
   opens an order, a pallet or an exception on arrival. Styles: ops-warehouse.css (wh-). */

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Btn, Card, Chip, Empty, Menu, PageHead, SearchField, Seg, Tabs } from "../../../components/ui";
import { useOps, setUi, assignWhException } from "../../../ops/store";
import { derive, type Derived } from "../../../ops/derive";
import { ZONES } from "../../../ops/seed";
import { fmtAgo, fmtTime, num, ymdOf } from "../../../ops/time";
import type { Movement, OpsState, OpsUi, WhException, WhOrder, Zone } from "../../../ops/types";
import { JobDrawer, JobLink, SysTag, Toaster, toast } from "./kit";
import { WhDrawer } from "./warehouse/WhDrawer";
import { WhExceptions } from "./warehouse/WhExceptions";
import {
  Caret, EX_KIND, ExpiryCell, MOVE_LABEL, OrderChip, SEVERITY, StockChip, STOCK_STATE, cls, custShort, expiresSoon, focusKind, isLoaded, qtyText, sortExceptions,
  warehouseStaff,
} from "./warehouse/common";
import "../../../styles/ops-warehouse.css";

type WhTab = OpsUi["whTab"];
const rowI = (i: number) => ({ "--i": Math.min(i, 14) }) as CSSProperties;

export default function Warehousing() {
  const s = useOps();
  const d = derive(s);
  const w = d.warehouse;
  const tab = s.ui.whTab;
  const focus = s.ui.whFocus;
  const kind = focusKind(s, focus);

  // The last order or pallet opened stays highlighted in its table after the sheet closes.
  const [last, setLast] = useState<string | null>(null);
  useEffect(() => {
    if (focus && (kind === "order" || kind === "pallet")) setLast(focus);
  }, [focus, kind]);
  // An exception link always lands on the Exceptions tab.
  useEffect(() => {
    if (kind === "exception" && tab !== "exceptions") setUi({ whTab: "exceptions" });
  }, [kind, tab]);

  const inToday = w.goodsIn.filter((o) => ymdOf(o.due) === d.today);
  const outToday = w.goodsOut.filter((o) => ymdOf(o.due) === d.today);
  const trCustomers = [...new Set(s.stock.filter((p) => p.system === "totalrecall").map((p) => p.customerId))].map((id) => custShort(s, id));

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "in", label: "Goods in", count: inToday.length },
    { id: "out", label: "Goods out", count: outToday.length },
    { id: "stock", label: "Stock and fulfilment", count: num(s.stock.length) },
    { id: "exceptions", label: "Exceptions", count: w.open.length },
  ];

  return (
    <div className="ui-page wh-page">
      <PageHead
        title="Warehousing"
        sub={
          num(w.used) + " of " + num(w.capacity) + " pallets stored · " + inToday.length + " goods in today · " + outToday.length + " goods out today · " +
          w.open.length + " open exception" + (w.open.length === 1 ? "" : "s")
        }
      >
        <Tabs items={tabs} value={tab} onPick={(id) => setUi({ whTab: id as WhTab, whFocus: null })} label="Warehousing sections" />
      </PageHead>

      <p className="wh-sor">
        <SysTag sys="navitas" />
        <span>
          Navitas is the system of record for stock{trCustomers.length ? ", and " + trCustomers.join(" and ") + "'s stock is on Total Recall" : ""}. Pulse reads both and
          raises tasks and exceptions. It never changes inventory.
        </span>
      </p>

      {tab === "overview" && <Overview s={s} d={d} inToday={inToday} outToday={outToday} />}
      {tab === "in" && <GoodsIn s={s} orders={inToday.length ? inToday : w.goodsIn} last={last} />}
      {tab === "out" && <GoodsOut s={s} orders={outToday.length ? outToday : w.goodsOut} last={last} />}
      {tab === "stock" && <StockTable s={s} last={last} />}
      {tab === "exceptions" && <WhExceptions s={s} />}

      <WhDrawer />
      <JobDrawer />
      <Toaster />
    </div>
  );
}

/* ── overview ─────────────────────────────────────────────────────────── */

const IN_TONE: Record<string, string> = { received: "is-ok", receiving: "is-accent", arrived: "is-info", scheduled: "" };
const OUT_TONE: Record<string, string> = { dispatched: "is-ok", loaded: "is-ok", packed: "is-info", picking: "is-accent", scheduled: "" };

function Overview({ s, d, inToday, outToday }: { s: OpsState; d: Derived; inToday: WhOrder[]; outToday: WhOrder[] }) {
  const w = d.warehouse;
  const states = (Object.keys(STOCK_STATE) as (keyof typeof STOCK_STATE)[]).map((k) => ({ k, n: s.stock.filter((p) => p.state === k).length }));
  const received = inToday.filter((o) => o.status === "received").length;
  const bookedIn = inToday.reduce((t, o) => t + o.palletIds.length, 0);
  const expected = inToday.reduce((t, o) => t + o.pallets, 0);
  const gone = outToday.filter(isLoaded).length;
  const openOut = outToday.filter((o) => !isLoaded(o)).sort((a, b) => a.due.localeCompare(b.due));
  const today = d.today;
  const nowMs = Date.now();
  const moves = s.movements.filter((m) => ymdOf(m.at) === today && new Date(m.at).getTime() <= nowMs);
  // One line per order and step: "Picked 6 pallets, CC-SO-2281, to Marshalling lane 2".
  const groups: { key: string; at: string; type: Movement["type"]; ref: string; where: string; pallets: string[]; by: string[] }[] = [];
  for (const m of moves) {
    const key = m.type + "|" + m.ref + "|" + m.at.slice(0, 16);
    const g = groups.find((x) => x.key === key);
    if (g) {
      g.pallets.push(m.palletId);
      if (!g.by.includes(m.by)) g.by.push(m.by);
    } else groups.push({ key, at: m.at, type: m.type, ref: m.ref, where: m.to || m.from || "", pallets: [m.palletId], by: [m.by] });
  }
  const staff = warehouseStaff(s);

  return (
    <>
      <div className="wh-ov">
        <Card title="Space by zone" meta={num(w.used) + " of " + num(w.capacity) + " pallet places, one per stock record"} style={{ "--i": 0 } as CSSProperties}>
          <div className="wh-zones">
            {w.zones.map((z) => (
              <div key={z.zone} className="wh-zone">
                <div className="wh-zone-top">
                  <b>{z.zone}</b>
                  <small>{ZONES[z.zone as Zone].label}</small>
                  <span className="wh-num">
                    {num(z.used)} <em>of {num(z.capacity)}</em>
                  </span>
                </div>
                <span className={cls("wh-meter", z.pct >= 0.88 && "is-high")} aria-hidden="true">
                  <i>
                    <b style={{ transform: "scaleX(" + Math.min(1, z.pct) + ")" }} />
                  </i>
                </span>
                <small className="wh-zone-foot">
                  {Math.round(z.pct * 100)}% used · {num(z.capacity - z.used)} free
                </small>
              </div>
            ))}
          </div>
          <div className="wh-states">
            {states.map(({ k, n }) => (
              <div key={k}>
                <small>{STOCK_STATE[k][1]}</small>
                <b className="wh-num">{num(n)}</b>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Goods in today"
          meta={received + " of " + inToday.length + " received · " + bookedIn + " of " + expected + " pallets booked in"}
          actions={
            <Btn size="sm" variant="ghost" onClick={() => setUi({ whTab: "in" })}>
              All
            </Btn>
          }
          style={{ "--i": 1 } as CSSProperties}
        >
          <Strip orders={inToday} tone={IN_TONE} weight={(o) => o.pallets} label="Goods in by order, sized by pallets" />
          <div className="wh-olist">
            {inToday
              .slice()
              .sort((a, b) => a.due.localeCompare(b.due))
              .map((o) => (
                <OrderLine key={o.id} s={s} o={o} right={<span className="wh-num">{o.palletIds.length + " of " + o.pallets}</span>} />
              ))}
          </div>
        </Card>

        <Card
          title="Goods out today"
          meta={gone + " of " + outToday.length + " loaded or gone · " + w.pickedLines + " of " + w.pickLines + " lines picked on open orders"}
          actions={
            <Btn size="sm" variant="ghost" onClick={() => setUi({ whTab: "out" })}>
              All
            </Btn>
          }
          style={{ "--i": 2 } as CSSProperties}
        >
          <Strip orders={outToday} tone={OUT_TONE} weight={(o) => o.lines} label="Goods out by order, sized by lines" />
          <div className="wh-olist">
            {openOut.slice(0, 7).map((o) => (
              <OrderLine
                key={o.id}
                s={s}
                o={o}
                right={
                  <span className="ui-bar wh-bar">
                    <i>
                      <b style={{ width: (o.picked / Math.max(1, o.lines)) * 100 + "%" }} />
                    </i>
                    <span className="wh-num">
                      {o.picked}/{o.lines}
                    </span>
                  </span>
                }
              />
            ))}
            {openOut.length > 7 && (
              <button type="button" className="wh-more" onClick={() => setUi({ whTab: "out" })}>
                {openOut.length - 7} more open orders
              </button>
            )}
          </div>
        </Card>
      </div>

      <div className="wh-ov2">
        <Card pad={false} title="Open exceptions" meta={w.open.length + " need a person"} style={{ "--i": 3 } as CSSProperties}
          actions={
            <Btn size="sm" variant="ghost" onClick={() => setUi({ whTab: "exceptions" })}>
              All
            </Btn>
          }
        >
          {w.open.length === 0 ? (
            <Empty title="Nothing open" sub="Every warehouse exception is resolved." />
          ) : (
            <div className="wh-oxl">
              {sortExceptions(w.open).map((x, i) => (
                  <OpenException key={x.id} x={x} i={i} staff={staff.map((p) => p.name)} />
                ))}
            </div>
          )}
        </Card>

        <Card pad={false} title="Movements today" meta={moves.length + " pallet moves so far, read from Navitas and Total Recall"} style={{ "--i": 4 } as CSSProperties}>
          <div className="wh-mvl">
            {groups.slice(0, 8).map((g, i) => {
              const order = s.orders.find((o) => o.ref === g.ref);
              const one = g.pallets.length === 1 ? g.pallets[0] : null;
              const canOpen = one ? s.stock.some((p) => p.palletId === one) : !!order;
              return (
                <div key={g.key} className="wh-mv" style={rowI(i)}>
                  <time className="wh-num">{fmtTime(g.at)}</time>
                  <span className="wh-mv-text">
                    <b>
                      {MOVE_LABEL[g.type]} {g.pallets.length === 1 ? "1 pallet" : g.pallets.length + " pallets"}
                    </b>
                    <button type="button" className="op-link" disabled={!canOpen} onClick={() => setUi({ whFocus: one && s.stock.some((p) => p.palletId === one) ? one : order?.id || null })}>
                      {g.ref}
                    </button>
                    <small>
                      {g.type === "receipt"
                        ? "into " + g.where
                        : g.type === "dispatch"
                          ? "onto the vehicle"
                          : g.type === "putaway" && g.pallets.length > 1
                            ? "to their locations"
                            : "to " + g.where}
                      {order ? " · " + custShort(s, order.customerId) : ""}
                    </small>
                  </span>
                  <span className="wh-faint wh-mv-by">{g.by.join(", ")}</span>
                </div>
              );
            })}
            {groups.length === 0 && <Empty title="No movements yet today" />}
          </div>
        </Card>
      </div>
    </>
  );
}

function Strip({ orders, tone, weight, label }: { orders: WhOrder[]; tone: Record<string, string>; weight: (o: WhOrder) => number; label: string }) {
  const sorted = orders.slice().sort((a, b) => a.due.localeCompare(b.due));
  return (
    <div className="wh-strip" role="img" aria-label={label}>
      {sorted.map((o) => (
        <i key={o.id} className={tone[o.status] || ""} style={{ flexGrow: Math.max(1, weight(o)) }} title={o.ref + ": " + o.status} />
      ))}
    </div>
  );
}

function OrderLine({ s, o, right }: { s: OpsState; o: WhOrder; right: ReactNode }) {
  const flagged = s.whExceptions.some((x) => x.orderId === o.id && x.state !== "resolved");
  return (
    <button type="button" className="wh-oline" onClick={() => setUi({ whFocus: o.id })}>
      <time className="wh-num">{fmtTime(o.due)}</time>
      <span className="wh-oline-who">
        <b>{custShort(s, o.customerId)}</b>
        <small>
          {o.ref}
          {flagged ? " · exception open" : ""}
        </small>
      </span>
      {right}
      <OrderChip o={o} />
    </button>
  );
}

function OpenException({ x, i, staff }: { x: WhException; i: number; staff: string[] }) {
  const go = () => setUi({ whTab: "exceptions", whFocus: x.id });
  return (
    <div className="wh-ox" style={rowI(i)}>
      <span className={cls("wh-sev", "is-" + x.severity)} aria-hidden="true" />
      <button type="button" className="wh-ox-text" onClick={go}>
        <b>{x.title}</b>
        <small>
          {x.id} · {SEVERITY[x.severity][1]} · {EX_KIND[x.kind]} · {fmtAgo(x.raisedAt)} ago{x.assignee ? " · " + x.assignee : ""}
        </small>
      </button>
      <SysTag sys={x.system} />
      <div className="wh-ox-act">
        {x.state === "open" ? (
          <Menu
            label="Assign to"
            align="end"
            items={staff.map((name) => ({
              label: name,
              onSelect: () => {
                assignWhException(x.id, name);
                toast(x.id + " assigned to " + name, "Logged in Activity. Navitas is not changed.");
              },
            }))}
            trigger={(on, toggle) => (
              <Btn size="sm" variant="primary" on={on} onClick={toggle}>
                Assign <Caret />
              </Btn>
            )}
          />
        ) : (
          <Btn size="sm" onClick={go}>
            Resolve
          </Btn>
        )}
      </div>
    </div>
  );
}

/* ── goods in ─────────────────────────────────────────────────────────── */

function GoodsIn({ s, orders, last }: { s: OpsState; orders: WhOrder[]; last: string | null }) {
  const list = orders.slice().sort((a, b) => a.due.localeCompare(b.due));
  const received = list.filter((o) => o.status === "received").length;
  return (
    <Card pad={false} title="Goods in" meta={list.length + " deliveries due today · " + received + " received"}>
      <div className="ui-table wh-table wh-t-in">
        <div className="ui-tr is-head">
          <span>Reference</span>
          <span>Customer</span>
          <span className="wh-c-carrier">Carrier</span>
          <span>Due</span>
          <span className="is-end">Pallets in</span>
          <span>Status</span>
          <span className="wh-c-sys">System</span>
        </div>
        {list.map((o, i) => {
          const ex = s.whExceptions.find((x) => x.orderId === o.id && x.state !== "resolved");
          return (
            <div key={o.id} className={cls("ui-tr is-click", last === o.id && "is-selected")} style={rowI(i)} onClick={() => setUi({ whFocus: o.id })}>
              <span className="ui-td">
                <span className="wh-two">
                  <b>{o.ref}</b>
                  <small>{o.id}</small>
                </span>
              </span>
              <span className="ui-td">{custShort(s, o.customerId)}</span>
              <span className="ui-td wh-c-carrier">{o.carrier}</span>
              <span className="ui-td wh-num">{fmtTime(o.due)}</span>
              <span className="ui-td is-num">
                {o.palletIds.length} <span className="wh-faint">of {o.pallets}</span>
              </span>
              <span className="ui-td wh-cell-chips">
                <OrderChip o={o} />
                {ex && <Chip tone="warn">{EX_KIND[ex.kind]}</Chip>}
              </span>
              <span className="ui-td wh-c-sys">
                <SysTag sys={o.system} />
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* ── goods out ────────────────────────────────────────────────────────── */

const Tick = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12.5 4.2 4.2L19 7" />
  </svg>
);

function GoodsOut({ s, orders, last }: { s: OpsState; orders: WhOrder[]; last: string | null }) {
  const list = orders.slice().sort((a, b) => Number(isLoaded(a)) - Number(isLoaded(b)) || a.due.localeCompare(b.due));
  const lines = list.reduce((t, o) => t + o.lines, 0);
  const picked = list.reduce((t, o) => t + o.picked, 0);
  return (
    <Card pad={false} title="Goods out" meta={list.length + " orders today · " + picked + " of " + lines + " lines picked · " + list.filter(isLoaded).length + " loaded or gone"}>
      <div className="ui-table wh-table wh-t-out">
        <div className="ui-tr is-head">
          <span>Reference</span>
          <span>Customer</span>
          <span className="wh-c-due">Due</span>
          <span className="is-end wh-c-pal">Pallets</span>
          <span>Picked</span>
          <span className="wh-c-packed">Packed</span>
          <span className="wh-c-loaded">Loaded</span>
          <span className="wh-c-job">Transport job</span>
          <span>Status</span>
          <span className="wh-c-sys">System</span>
        </div>
        {list.map((o, i) => {
          const job = o.jobId ? s.jobs.find((j) => j.id === o.jobId) : undefined;
          const packed = o.packed >= o.lines;
          return (
            <div key={o.id} className={cls("ui-tr is-click", last === o.id && "is-selected")} style={rowI(i)} onClick={() => setUi({ whFocus: o.id })}>
              <span className="ui-td">
                <span className="wh-two">
                  <b>{o.ref}</b>
                  <small>{o.id}</small>
                </span>
              </span>
              <span className="ui-td">{custShort(s, o.customerId)}</span>
              <span className="ui-td wh-num wh-c-due">{fmtTime(o.due)}</span>
              <span className="ui-td is-num wh-c-pal">{o.pallets}</span>
              <span className="ui-td">
                <span className="ui-bar wh-bar">
                  <i>
                    <b style={{ width: (o.picked / Math.max(1, o.lines)) * 100 + "%" }} />
                  </i>
                  <span className="wh-num">
                    {o.picked} of {o.lines}
                  </span>
                </span>
              </span>
              <span className={cls("ui-td wh-c-packed", packed ? "wh-yes" : "wh-faint")}>{packed ? <Tick /> : "Not yet"}</span>
              <span className={cls("ui-td wh-c-loaded", isLoaded(o) ? "wh-yes" : "wh-faint")}>{isLoaded(o) ? <Tick /> : "Not yet"}</span>
              <span className="ui-td wh-c-job" onClick={(e) => e.stopPropagation()}>
                {job ? <JobLink job={job} /> : <span className="wh-faint">{o.status === "dispatched" ? "Gone" : "Not linked"}</span>}
              </span>
              <span className="ui-td">
                <OrderChip o={o} />
              </span>
              <span className="ui-td wh-c-sys">
                <SysTag sys={o.system} />
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* ── stock and fulfilment ─────────────────────────────────────────────── */

const PAGE = 50;

function StockTable({ s, last }: { s: OpsState; last: string | null }) {
  const [q, setQ] = useState("");
  const [cust, setCust] = useState<string | null>(null);
  const [zone, setZone] = useState<string>("all");
  const [soon, setSoon] = useState(false);
  const [hold, setHold] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [q, cust, zone, soon, hold]);

  const customers = useMemo(() => {
    const ids = [...new Set(s.stock.map((p) => p.customerId))];
    return ids.map((id) => ({ id, name: custShort(s, id), n: s.stock.filter((p) => p.customerId === id).length })).sort((a, b) => a.name.localeCompare(b.name));
  }, [s]);

  const rows = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const out = s.stock.filter((p) => {
      if (cust && p.customerId !== cust) return false;
      if (zone !== "all" && p.zone !== zone) return false;
      if (soon && !expiresSoon(p)) return false;
      if (hold && p.state !== "hold") return false;
      if (!words.length) return true;
      const hay = [p.palletId, p.sku, p.desc, p.location, p.batch, custShort(s, p.customerId)].filter(Boolean).join(" ").toLowerCase();
      return words.every((wd) => hay.includes(wd));
    });
    if (soon) out.sort((a, b) => (a.expiry || "").localeCompare(b.expiry || ""));
    return out;
  }, [s, q, cust, zone, soon, hold]);

  const base = s.stock.filter((p) => (!cust || p.customerId === cust) && (zone === "all" || p.zone === zone));
  const soonN = base.filter(expiresSoon).length;
  const holdN = base.filter((p) => p.state === "hold").length;
  const zoneCount = (z: string) => s.stock.filter((p) => (!cust || p.customerId === cust) && (z === "all" || p.zone === z)).length;
  const custName = cust ? customers.find((c) => c.id === cust)?.name : null;
  const anyFilter = !!(q || cust || zone !== "all" || soon || hold);

  return (
    <Card pad={false} className="wh-stock">
      <div className="wh-toolbar">
        <SearchField value={q} onChange={setQ} placeholder="Pallet, SKU, batch or location" />
        <Menu
          label="Customer"
          items={[
            { label: "All customers", onSelect: () => setCust(null) },
            "divider",
            ...customers.map((c) => ({ label: c.name + " (" + num(c.n) + ")", onSelect: () => setCust(c.id) })),
          ]}
          trigger={(on, toggle) => (
            <Btn size="sm" on={on || !!cust} onClick={toggle}>
              Customer: {custName || "All"} <Caret />
            </Btn>
          )}
        />
        <Seg
          size="sm"
          label="Zone"
          value={zone}
          onPick={setZone}
          items={["all", "Ambient", "Chilled", "Floor"].map((z) => ({ id: z, label: z === "all" ? "All zones" : z, count: num(zoneCount(z)) }))}
        />
        <Btn size="sm" on={soon} onClick={() => setSoon(!soon)} aria-pressed={soon}>
          Expiring soon <span className="wh-count">{soonN}</span>
        </Btn>
        <Btn size="sm" on={hold} onClick={() => setHold(!hold)} aria-pressed={hold}>
          On hold <span className="wh-count">{holdN}</span>
        </Btn>
        {anyFilter && (
          <Btn
            size="sm"
            variant="ghost"
            onClick={() => {
              setQ("");
              setCust(null);
              setZone("all");
              setSoon(false);
              setHold(false);
            }}
          >
            Clear
          </Btn>
        )}
      </div>
      <div className="wh-stock-meta">
        {num(rows.length)} of {num(s.stock.length)} pallets
        {soon ? ", soonest expiry first" : ""}. Read from Navitas and Total Recall (simulated).
      </div>
      {rows.length === 0 ? (
        <Empty title="No pallets match" sub="Try another customer, zone or search." />
      ) : (
        <div className="ui-table wh-table wh-t-stock">
          <div className="ui-tr is-head">
            <span>Pallet</span>
            <span>SKU and description</span>
            <span className="wh-c-cust">Customer</span>
            <span className="wh-c-loc">Location</span>
            <span className="wh-c-zone">Zone</span>
            <span className="is-end">Quantity</span>
            <span className="wh-c-batch">Batch</span>
            <span className="wh-c-exp">Expiry</span>
            <span className="wh-c-sys">System</span>
            <span className="wh-c-state">State</span>
          </div>
          {rows.slice(0, limit).map((p, i) => (
            <div
              key={p.palletId}
              className={cls("ui-tr is-click", last === p.palletId && "is-selected")}
              style={rowI(i)}
              onClick={() => setUi({ whFocus: p.palletId })}
            >
              <span className="ui-td wh-mono">{p.palletId}</span>
              <span className="ui-td">
                <span className="wh-two">
                  <b>{p.desc}</b>
                  <small className="wh-mono">{p.sku}</small>
                </span>
              </span>
              <span className="ui-td wh-c-cust">{custShort(s, p.customerId)}</span>
              <span className="ui-td wh-mono wh-c-loc">{p.location}</span>
              <span className="ui-td wh-c-zone">{p.zone}</span>
              <span className="ui-td is-num">{qtyText(p)}</span>
              <span className="ui-td wh-mono wh-c-batch">{p.batch || <span className="wh-faint">None</span>}</span>
              <span className="ui-td wh-c-exp">
                <ExpiryCell expiry={p.expiry} />
              </span>
              <span className="ui-td wh-c-sys">
                <SysTag sys={p.system} />
              </span>
              <span className="ui-td wh-c-state">
                <StockChip state={p.state} />
              </span>
            </div>
          ))}
        </div>
      )}
      {rows.length > limit && (
        <div className="wh-pager">
          <span>
            Showing {num(limit)} of {num(rows.length)}
          </span>
          <Btn size="sm" onClick={() => setLimit(limit + PAGE)}>
            Show {Math.min(PAGE, rows.length - limit)} more
          </Btn>
        </div>
      )}
    </Card>
  );
}
