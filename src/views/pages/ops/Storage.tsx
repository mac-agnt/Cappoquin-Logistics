/* Document storage: requests, boxes, collections and intake for the storage customers.
   Total Recall is the system of record for every box and customers already request through
   the Total Recall portal; Pulse reads it, keeps the work moving and records each step. Every
   update back to Total Recall is simulated. ui.storageTab picks the tab; ui.requestId (default
   the urgent Keane Dalton retrieval) and ui.boxId open the right record on arrival.
   Styles: ops-storage.css (st-). */

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Avatar, Btn, Card, Chip, Drawer, Empty, Menu, PageHead, SearchField, Seg, Stat, Tabs } from "../../../components/ui";
import { useOps, setUi, assignRequest, advanceBox } from "../../../ops/store";
import { derive, type Derived } from "../../../ops/derive";
import { HERO } from "../../../ops/seed";
import { fmtDay, fmtStamp, fmtTime, num, ymdOf } from "../../../ops/time";
import type { Box, OpsState, OpsUi, StoreRequest } from "../../../ops/types";
import { Facts, JobDrawer, SimNote, SysTag, Toaster, custOf, toast } from "./kit";
import {
  BOX_STATUS, BOX_STEPS, BoxChip, BoxDetail, KIND_LABEL, NEXT_DONE, NEXT_LABEL, ReqStateChip, cls, locText, plural,
} from "./storage/BoxDetail";
import "../../../styles/ops-storage.css";

type StTab = OpsUi["storageTab"];
const rowI = (i: number) => ({ "--i": Math.min(i, 14) }) as CSSProperties;
const short = (s: OpsState, id: string) => s.customers.find((c) => c.id === id)?.short || id;

const Caret = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

/** Records staff who can take a request. */
const recordsStaff = (s: OpsState) => s.staff.filter((p) => p.team === "storage");
/** Runs a box can go out on: the records van, or today's local transport runs. */
const runsFor = (s: OpsState, today: string) => ["Records van", ...s.routes.filter((r) => r.date === today && r.region === "Local").map((r) => r.code + " " + r.region)];

/** Ticks every 30 seconds so countdowns stay honest. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  return now;
}

const dur = (ms: number) => {
  const m = Math.round(Math.abs(ms) / 60_000);
  if (m < 60) return m + " min";
  const h = Math.floor(m / 60);
  return h < 24 ? h + " h " + (m % 60) + " min" : plural(Math.round(h / 24), "day");
};

function dueText(r: StoreRequest, now: number) {
  const base = "Due " + fmtDay(ymdOf(r.dueBy)).toLowerCase() + " " + fmtTime(r.dueBy);
  if (r.state === "done") return base;
  const ms = new Date(r.dueBy).getTime() - now;
  return base + (ms >= 0 ? ", in " + dur(ms) : ", " + dur(ms) + " past due");
}

/** Open requests first, urgent first, then by due time; done last. */
const sortRequests = (list: StoreRequest[]) =>
  list.slice().sort((a, b) => Number(a.state === "done") - Number(b.state === "done") || Number(b.urgency === "urgent") - Number(a.urgency === "urgent") || a.dueBy.localeCompare(b.dueBy));

const lastCustody = (b: Box) => b.custody[b.custody.length - 1];
const requestFor = (s: OpsState, boxId: string) =>
  s.requests.find((r) => r.boxIds.includes(boxId) && r.state !== "done") ||
  s.requests.filter((r) => r.boxIds.includes(boxId)).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))[0];

/* ── page ─────────────────────────────────────────────────────────────── */

export default function Storage() {
  const s = useOps();
  const d = derive(s);
  const st = d.storage;
  const tab = s.ui.storageTab;
  const drawerBox = tab !== "requests" && s.ui.boxId ? s.boxes.find((b) => b.id === s.ui.boxId) : undefined;

  const tabs = [
    { id: "requests", label: "Requests", count: st.openRequests.length },
    { id: "boxes", label: "Boxes", count: s.boxes.length },
    { id: "collections", label: "Collections and intake", count: st.collections.length },
  ];

  return (
    <div className="ui-page st-page">
      <PageHead
        title="Document storage"
        sub={
          num(st.boxesHeld) + " boxes held across " + plural(st.customers.length, "storage customer") + " · " + plural(st.openRequests.length, "open request") + " · " +
          st.urgent.length + " urgent · " + num(st.receivedToday) + " received today"
        }
      >
        <Tabs items={tabs} value={tab} onPick={(id) => setUi({ storageTab: id as StTab, boxId: id === "requests" ? s.ui.boxId : null })} label="Document storage sections" />
      </PageHead>

      <p className="st-sor">
        <SysTag sys="totalrecall" />
        <span>
          Total Recall is the system of record for every box, and customers already request retrievals through the Total Recall portal. Pulse reads it and records each
          step; updates back to Total Recall are simulated.
        </span>
      </p>

      {tab === "requests" && <Requests s={s} d={d} />}
      {tab === "boxes" && <Boxes s={s} d={d} />}
      {tab === "collections" && <Collections s={s} d={d} />}

      {drawerBox && (
        <Drawer
          open
          onClose={() => setUi({ boxId: null })}
          width={600}
          title={drawerBox.id}
          sub={short(s, drawerBox.customerId) + " · " + locText(drawerBox)}
          actions={<SysTag sys="totalrecall" />}
        >
          <BoxDrawerBody s={s} box={drawerBox} />
        </Drawer>
      )}
      <JobDrawer />
      <Toaster />
    </div>
  );
}

/* ── requests ─────────────────────────────────────────────────────────── */

function Requests({ s, d }: { s: OpsState; d: Derived }) {
  const now = useNow();
  const list = sortRequests(s.requests);
  const byBox = s.ui.boxId ? requestFor(s, s.ui.boxId) : undefined;
  const sel = list.find((r) => r.id === s.ui.requestId) || byBox || list.find((r) => r.id === HERO.retrieval) || list[0];
  const pane = useRef<HTMLDivElement>(null);
  const arrived = useRef(false);
  useEffect(() => {
    // Arriving from a link: bring the detail into view on narrow screens.
    if (arrived.current) return;
    arrived.current = true;
    if (s.ui.requestId && pane.current && pane.current.getBoundingClientRect().top > window.innerHeight * 0.8) pane.current.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [s.ui.requestId]);
  const open = list.filter((r) => r.state !== "done").length;

  return (
    <div className="st-split">
      <Card pad={false} title="Requests" meta={open + " open · " + (list.length - open) + " done"} className="st-reqcard">
        <div className="st-reqs" role="listbox" aria-label="Storage requests">
          {list.map((r, i) => (
            <button
              key={r.id}
              type="button"
              role="option"
              aria-selected={sel?.id === r.id}
              className={cls("st-req", sel?.id === r.id && "is-on", r.state === "done" && "is-done")}
              style={rowI(i)}
              onClick={() => setUi({ requestId: r.id, boxId: r.boxIds[0] || null })}
            >
              <span className="st-req-top">
                <b>{short(s, r.customerId)}</b>
                {r.urgency === "urgent" && r.state !== "done" && <Chip tone="bad">Urgent</Chip>}
                <span className="ui-spacer" />
                <ReqStateChip r={r} />
              </span>
              <span className="st-req-line">
                {r.id} · {KIND_LABEL[r.kind]} · {plural(r.boxes, "box", "boxes")} · via {r.via}
              </span>
              <span className="st-req-line">
                {r.by} · <span className={cls(r.state !== "done" && new Date(r.dueBy).getTime() < now && "st-late")}>due {fmtDay(ymdOf(r.dueBy)).toLowerCase()} {fmtTime(r.dueBy)}</span>
              </span>
            </button>
          ))}
        </div>
      </Card>
      <div ref={pane} className="st-pane">
        {sel ? <RequestDetail key={sel.id} s={s} d={d} r={sel} now={now} /> : <Card><Empty title="No requests" sub="Nothing has come in from Total Recall." /></Card>}
      </div>
    </div>
  );
}

function RequestDetail({ s, d, r, now }: { s: OpsState; d: Derived; r: StoreRequest; now: number }) {
  const c = custOf(s, r.customerId);
  const boxes = r.boxIds.map((id) => s.boxes.find((b) => b.id === id)).filter((b): b is Box => !!b);
  const boxId = s.ui.boxId && r.boxIds.includes(s.ui.boxId) ? s.ui.boxId : r.boxIds[0];
  const box = boxes.find((b) => b.id === boxId);
  const late = r.state !== "done" && new Date(r.dueBy).getTime() < now;
  const sameStep = boxes.length > 1 && boxes.every((b) => b.status === boxes[0].status) && NEXT_LABEL[boxes[0].status];

  return (
    <Card
      className="st-detail"
      title={r.id + " · " + KIND_LABEL[r.kind]}
      meta={c?.name}
      actions={
        <>
          {r.urgency === "urgent" && r.state !== "done" && <Chip tone="bad">Urgent</Chip>}
          <ReqStateChip r={r} />
        </>
      }
    >
      <div className={cls("st-due", r.urgency === "urgent" && r.state !== "done" && "is-urgent", late && "is-late")}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 7.5V12l3 2" />
        </svg>
        <b>{dueText(r, now)}</b>
        {r.note && <span>{r.note}</span>}
      </div>

      <Facts
        rows={[
          ["Customer", c?.name],
          ["Requested by", r.by + ", via " + r.via],
          ["Requested", fmtStamp(r.requestedAt)],
          ["Boxes", plural(r.boxes, "box", "boxes") + (r.boxIds.length ? ": " + r.boxIds.join(", ") : ", new to the archive")],
          ["Assigned", r.assignee ? r.assignee + (r.run ? " on " + r.run : "") : <span className="st-faint">Nobody yet</span>],
        ]}
      />

      {r.state === "open" && <AssignBar s={s} d={d} r={r} />}

      {boxes.length > 1 && (
        <div className="st-boxpick">
          <Seg
            size="sm"
            label="Boxes in this request"
            value={boxId}
            onPick={(id) => setUi({ boxId: id })}
            items={boxes.map((b) => ({ id: b.id, label: b.id }))}
          />
          {sameStep && r.state !== "open" && (
            <Btn
              size="sm"
              onClick={() => {
                const step = NEXT_DONE[boxes[0].status];
                boxes.forEach((b) => advanceBox(b.id));
                toast(plural(boxes.length, "box", "boxes") + " " + step, r.id + ": custody updated for each box. Total Recall update simulated.");
              }}
            >
              {NEXT_LABEL[boxes[0].status]} for all {boxes.length}
            </Btn>
          )}
        </div>
      )}

      {box && <BoxDetail s={s} box={box} action={<BoxAction box={box} req={r} />} />}

      {!boxes.length && (
        <p className="st-nobox">
          {r.kind === "collection"
            ? plural(r.boxes, "new box", "new boxes") + " to collect from " + (c?.short || "the customer") + ". They get Total Recall barcodes at intake."
            : plural(r.boxes, "box", "boxes") + " received and barcoded at intake."}
        </p>
      )}
    </Card>
  );
}

function AssignBar({ s, d, r }: { s: OpsState; d: Derived; r: StoreRequest }) {
  const staff = recordsStaff(s);
  const runs = runsFor(s, d.today);
  const [who, setWho] = useState(() => (staff.find((p) => /operative/i.test(p.role)) || staff[0])?.name || "");
  const [run, setRun] = useState(runs[0]);
  const assign = () => {
    if (!who) return;
    assignRequest(r.id, who, run);
    toast(r.id + " assigned to " + who, "On " + run + ". Logged in Activity. Total Recall update simulated.");
  };
  return (
    <div className="st-assign">
      <div className="st-assign-row">
        <small>Who</small>
        <Seg size="sm" label="Records staff" value={who} onPick={setWho} items={staff.map((p) => ({ id: p.name, label: p.name }))} />
      </div>
      <div className="st-assign-row">
        <small>Run</small>
        <Seg size="sm" label="Run" value={run} onPick={setRun} items={runs.map((x) => ({ id: x, label: x }))} />
      </div>
      <div className="st-assign-go">
        <Btn variant="primary" onClick={assign} disabled={!who}>
          Assign to {who.split(" ")[0]}
        </Btn>
        <SimNote>Pulse records the assignment; Total Recall would get the same update (simulated).</SimNote>
      </div>
    </div>
  );
}

/** The one next step for a box, from the custody chain's current status. */
function BoxAction({ box, req }: { box: Box; req?: StoreRequest }) {
  const label = NEXT_LABEL[box.status];
  if (!label)
    return (
      <p className="st-hint">
        Stored at {locText(box)}. Nothing to do until a request comes in.
      </p>
    );
  const blocked = !!req && req.state === "open";
  const go = () => {
    advanceBox(box.id);
    toast(box.id + " " + NEXT_DONE[box.status], "Chain of custody and Activity updated. Total Recall update simulated.");
  };
  return (
    <div className="st-next">
      <Btn variant="primary" disabled={blocked} onClick={go}>
        {label}
      </Btn>
      <span>{blocked ? "Assign the request first." : "Adds a custody event and an Activity entry. Total Recall update simulated."}</span>
    </div>
  );
}

/* ── boxes ────────────────────────────────────────────────────────────── */

function Boxes({ s, d }: { s: OpsState; d: Derived }) {
  const [q, setQ] = useState("");
  const [cust, setCust] = useState<string | null>(null);
  const [status, setStatus] = useState("all");
  const customers = d.storage.customers;
  const rows = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return s.boxes
      .filter((b) => {
        if (cust && b.customerId !== cust) return false;
        if (status !== "all" && b.status !== status) return false;
        if (!words.length) return true;
        const hay = [b.id, b.barcode, b.desc, b.dept, locText(b), short(s, b.customerId)].join(" ").toLowerCase();
        return words.every((w) => hay.includes(w));
      })
      .sort((a, b) => lastCustody(b).at.localeCompare(lastCustody(a).at));
  }, [s, q, cust, status]);
  const inCust = s.boxes.filter((b) => !cust || b.customerId === cust);
  const custName = cust ? short(s, cust) : null;

  return (
    <Card pad={false} className="st-boxes">
      <div className="st-toolbar">
        <SearchField value={q} onChange={setQ} placeholder="Box, barcode, description or location" />
        <Menu
          label="Customer"
          items={[
            { label: "All customers", onSelect: () => setCust(null) },
            "divider",
            ...customers.map((c) => ({ label: c.short + " (" + s.boxes.filter((b) => b.customerId === c.id).length + ")", onSelect: () => setCust(c.id) })),
          ]}
          trigger={(on, toggle) => (
            <Btn size="sm" on={on || !!cust} onClick={toggle}>
              Customer: {custName || "All"} <Caret />
            </Btn>
          )}
        />
        <Seg
          size="sm"
          label="Status"
          value={status}
          onPick={setStatus}
          items={[{ id: "all", label: "All", count: inCust.length }, ...BOX_STEPS.map((x) => ({ id: x, label: BOX_STATUS[x][1], count: inCust.filter((b) => b.status === x).length }))]}
        />
      </div>
      <div className="st-meta">
        {rows.length} of {s.boxes.length} box records read from Total Recall (simulated), most recent movement first. {num(d.storage.boxesHeld)} boxes held in all.
      </div>
      {rows.length === 0 ? (
        <Empty title="No boxes match" sub="Try another customer, status or search." />
      ) : (
        <div className="ui-table st-table st-t-box">
          <div className="ui-tr is-head">
            <span>Box</span>
            <span className="st-c-cust">Customer</span>
            <span>Description</span>
            <span className="st-c-loc">Location</span>
            <span>Status</span>
            <span className="st-c-last">Last movement</span>
          </div>
          {rows.map((b, i) => {
            const lc = lastCustody(b);
            return (
              <div key={b.id + ":" + b.barcode} className={cls("ui-tr is-click", s.ui.boxId === b.id && "is-selected")} style={rowI(i)} onClick={() => setUi({ boxId: b.id })}>
                <span className="ui-td">
                  <span className="st-two">
                    <b>{b.id}</b>
                    <small className="st-mono">{b.barcode}</small>
                  </span>
                </span>
                <span className="ui-td st-c-cust">{short(s, b.customerId)}</span>
                <span className="ui-td">
                  <span className="st-two">
                    <b className="is-plain">{b.desc}</b>
                    <small>{b.dept}</small>
                  </span>
                </span>
                <span className="ui-td st-c-loc st-loc">{locText(b)}</span>
                <span className="ui-td">
                  <BoxChip status={b.status} />
                </span>
                <span className="ui-td st-c-last">
                  <span className="st-two">
                    <b className="is-plain">{lc.event}</b>
                    <small>{fmtStamp(lc.at)}</small>
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function BoxDrawerBody({ s, box }: { s: OpsState; box: Box }) {
  const req = requestFor(s, box.id);
  return (
    <>
      {req && (
        <button type="button" className="st-reqlink" onClick={() => setUi({ storageTab: "requests", requestId: req.id, boxId: box.id })}>
          <span>
            <b>
              {req.id} · {KIND_LABEL[req.kind]}
            </b>
            <small>
              {req.by}, via {req.via} · {req.assignee ? "with " + req.assignee : "not assigned"}
            </small>
          </span>
          <ReqStateChip r={req} />
          <span className="st-reqlink-go">Open request</span>
        </button>
      )}
      <BoxDetail s={s} box={box} action={<BoxAction box={box} req={req && req.state !== "done" ? req : undefined} />} />
    </>
  );
}

/* ── collections and intake ───────────────────────────────────────────── */

function Collections({ s, d }: { s: OpsState; d: Derived }) {
  const now = useNow();
  const st = d.storage;
  const collections = st.collections.slice().sort((a, b) => a.dueBy.localeCompare(b.dueBy));
  const toCollect = collections.reduce((t, r) => t + r.boxes, 0);
  const intake = s.requests.filter((r) => r.kind === "intake" || r.kind === "return").sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  const staff = recordsStaff(s);
  const runs = runsFor(s, d.today);
  const maxHeld = Math.max(1, ...st.customers.map((c) => c.boxesHeld || 0));

  return (
    <>
      <div className="ui-grid is-3 st-stats">
        <Card style={{ "--i": 0 } as CSSProperties}>
          <Stat label="Open collections" value={collections.length} note={plural(toCollect, "new box", "new boxes") + " to collect"} />
        </Card>
        <Card style={{ "--i": 1 } as CSSProperties}>
          <Stat label="Received today" value={num(st.receivedToday)} note="Boxes collected, barcoded and put away" />
        </Card>
        <Card style={{ "--i": 2 } as CSSProperties}>
          <Stat label="Boxes held" value={num(st.boxesHeld)} note={"Across " + plural(st.customers.length, "customer") + " in Total Recall"} />
        </Card>
      </div>

      <div className="st-two-col">
        <Card pad={false} title="Open collections" meta={plural(collections.length, "collection") + ", " + plural(toCollect, "box", "boxes")} style={{ "--i": 3 } as CSSProperties}>
          {collections.length === 0 ? (
            <Empty title="No collections waiting" sub="New collection requests from Total Recall land here." />
          ) : (
            collections.map((r, i) => (
              <div key={r.id} className="st-row" style={rowI(i)}>
                <Avatar name={short(s, r.customerId)} size={30} />
                <div className="st-row-text">
                  <b>
                    {short(s, r.customerId)} · {plural(r.boxes, "box", "boxes")}
                  </b>
                  <small>
                    {r.id} · {r.by}, via {r.via} · {dueText(r, now).toLowerCase()}
                  </small>
                  {r.note && <small>{r.note}</small>}
                </div>
                {r.state === "open" ? (
                  <Menu
                    label="Assign collection"
                    align="end"
                    items={staff.map((p) => ({
                      label: p.name + ", " + runs[0],
                      onSelect: () => {
                        assignRequest(r.id, p.name, runs[0]);
                        toast(r.id + " assigned to " + p.name, "On " + runs[0] + ". Logged in Activity. Total Recall update simulated.");
                      },
                    }))}
                    trigger={(on, toggle) => (
                      <Btn size="sm" variant="primary" on={on} onClick={toggle}>
                        Assign <Caret />
                      </Btn>
                    )}
                  />
                ) : (
                  <span className="st-row-end">
                    <ReqStateChip r={r} />
                    <small>
                      {r.assignee}
                      {r.run ? " on " + r.run : ""}
                    </small>
                  </span>
                )}
              </div>
            ))
          )}
        </Card>

        <Card pad={false} title="Intake and returns" meta={num(st.receivedToday) + " boxes received today"} style={{ "--i": 4 } as CSSProperties}>
          {intake.map((r, i) => (
            <button key={r.id} type="button" className="st-row is-click" style={rowI(i)} onClick={() => setUi({ storageTab: "requests", requestId: r.id, boxId: r.boxIds[0] || null })}>
              <Avatar name={short(s, r.customerId)} size={30} />
              <span className="st-row-text">
                <b>
                  {short(s, r.customerId)} · {KIND_LABEL[r.kind].toLowerCase()} of {plural(r.boxes, "box", "boxes")}
                </b>
                <small>
                  {r.id} · {r.assignee ? r.assignee + " · " : ""}
                  {fmtStamp(r.dueBy)}
                </small>
                {r.note && <small>{r.note}</small>}
              </span>
              <ReqStateChip r={r} />
            </button>
          ))}
        </Card>
      </div>

      <Card pad={false} title="Boxes held by customer" meta={num(st.boxesHeld) + " in Total Recall"} className="st-held" style={{ "--i": 5 } as CSSProperties}>
        {st.customers
          .slice()
          .sort((a, b) => (b.boxesHeld || 0) - (a.boxesHeld || 0))
          .map((c, i) => {
            const open = st.openRequests.filter((r) => r.customerId === c.id).length;
            return (
              <div key={c.id} className="st-heldrow" style={rowI(i)}>
                <span className="st-heldrow-name">
                  <b>{c.name}</b>
                  <small>
                    {c.sector} · {c.town}
                  </small>
                </span>
                <span className="st-held-bar" aria-hidden="true">
                  <i>
                    <b style={{ transform: "scaleX(" + (c.boxesHeld || 0) / maxHeld + ")" }} />
                  </i>
                </span>
                <b className="st-num">{num(c.boxesHeld || 0)}</b>
                <span className="st-faint st-heldrow-open">{open ? plural(open, "open request") : "No open requests"}</span>
              </div>
            );
          })}
      </Card>
    </>
  );
}
