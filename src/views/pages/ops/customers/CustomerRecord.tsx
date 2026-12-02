/* One connected customer record: who they are, how their work arrives, the account-level rules
   (docket and pricing basis), then everything open for them across transport, warehousing and
   document storage, each with a link to the page that handles it. Read from the ops store only. */

import { useState, type CSSProperties, type ReactNode } from "react";
import { Avatar, Btn, Card, Chip, SectionHead, type Tone } from "../../../../components/ui";
import { openOps, setUi } from "../../../../ops/store";
import { derive } from "../../../../ops/derive";
import { BAND, rateFor } from "../../../../ops/seed";
import { euro, fmtDay, fmtStamp, kg, num } from "../../../../ops/time";
import type { Customer, Division, Inbound, Job, OpsEvent, OpsState, Region, StoreRequest, WhException, WhOrder } from "../../../../ops/types";
import { JobLink, JobStatusChip, SimNote, SysTag, placeOneLine, when } from "../kit";
import { DIV_LABEL, eventsFor, podTabOf, refTarget, storageTabOf, type CustIndex } from "./model";

const DIV_ORDER: Division[] = ["transport", "warehouse", "storage"];
const plural = (k: number, one: string, many = one + "s") => num(k) + " " + (k === 1 ? one : many);

function scrollTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

/** A list that shows its first few rows and a quiet "Show all" under them. */
function useMore(limit: number) {
  const [all, setAll] = useState(false);
  return {
    cut: <T,>(list: T[]) => (all ? list : list.slice(0, limit)),
    more: (total: number) =>
      total > limit ? (
        <button type="button" className="cu-more" onClick={() => setAll((a) => !a)}>
          {all ? "Show fewer" : "Show all " + num(total)}
        </button>
      ) : null,
  };
}

const cols = (c: string) => ({ "--cols": c }) as CSSProperties;

/** A grid cell the header figures can scroll to. */
const Slot = ({ id, wide, children }: { id: string; wide?: boolean; children: ReactNode }) => (
  <div id={"cu-sec-" + id} className={"cu-slot" + (wide ? " is-wide" : "")}>
    {children}
  </div>
);

export function CustomerRecord({ s, c, x }: { s: OpsState; c: Customer; x: CustIndex }) {
  const has = (d: Division) => c.divisions.includes(d);
  const transport = has("transport");
  const docsOut = x.podsOut.length + x.docketsMissing.length;
  // Half-width sections pair up; an odd one out takes the full row.
  const halves = [transport && "pricing", transport && "docs", has("warehouse") && "warehouse", has("storage") && "storage"].filter(Boolean) as string[];

  const figs: { id: string; label: string; value: ReactNode; tone?: Tone; show: boolean }[] = [
    { id: "jobs", label: "Jobs tomorrow", value: num(x.tomorrow.length), show: transport },
    { id: "pricing", label: "Awaiting a price", value: num(x.unpriced.length), tone: x.unpriced.length ? "warn" : undefined, show: transport },
    { id: "docs", label: "Documents outstanding", value: num(docsOut), tone: docsOut ? "warn" : undefined, show: transport },
    { id: "warehouse", label: "Pallets stored", value: num(x.stock), show: has("warehouse") },
    { id: "storage", label: "Boxes held", value: num(c.boxesHeld || 0), show: has("storage") },
  ];

  return (
    <div className="cu-record">
      <Card className="cu-head" style={{ "--i": 0 } as CSSProperties}>
        <div className="cu-id">
          <Avatar name={c.short} size={44} />
          <div className="cu-id-text">
            <h2>{c.name}</h2>
            <p>
              {c.sector}, {c.town}
            </p>
          </div>
          <div className="cu-divs">
            {DIV_ORDER.filter(has).map((d) => (
              <Chip key={d} tone="accent">
                {DIV_LABEL[d]}
              </Chip>
            ))}
          </div>
        </div>
        <dl className="cu-meta">
          <div>
            <dt>Customer since</dt>
            <dd>{c.since}</dd>
          </div>
          <div>
            <dt>Sage account</dt>
            <dd>
              <span className="cu-ref">{c.accountRef}</span>
              <SysTag sys="sage" />
            </dd>
          </div>
          <div>
            <dt>Contact</dt>
            <dd>
              {c.contact.name}
              <small>{c.contact.role}</small>
            </dd>
          </div>
          <div>
            <dt>Email and phone</dt>
            <dd>
              {c.contact.email}
              <small>{c.contact.phone}</small>
            </dd>
          </div>
        </dl>
        <div className="cu-figs" role="list">
          {figs
            .filter((f) => f.show)
            .map((f) => (
              <button key={f.id} type="button" role="listitem" className={"cu-fig" + (f.tone ? " is-" + f.tone : "")} onClick={() => scrollTo("cu-sec-" + f.id)}>
                <b>{f.value}</b>
                <span>{f.label}</span>
              </button>
            ))}
        </div>
      </Card>

      <SectionHead title="Account setup" meta="Account-level rules every job for this customer follows" />
      <div className="cu-setup">
        <Arrival c={c} />
        {transport && <DocketRules c={c} />}
        <PricingBasis c={c} span={transport} />
      </div>

      <SectionHead title="Connected records" meta="Read from Eureka, Navitas and Total Recall. Simulated in this demo." />
      <div className="cu-sections">
        {transport && (
          <Slot id="jobs" wide>
            <JobsSection s={s} c={c} x={x} />
          </Slot>
        )}
        {halves.map((h, i) => (
          <Slot key={h} id={h} wide={i === halves.length - 1 && halves.length % 2 === 1}>
            {h === "pricing" ? <PricingSection c={c} x={x} /> : h === "docs" ? <DocsSection s={s} x={x} /> : h === "warehouse" ? <WarehouseSection x={x} /> : <StorageSection s={s} c={c} x={x} />}
          </Slot>
        ))}
        <Slot id="comms" wide>
          <CommsSection s={s} c={c} x={x} />
        </Slot>
      </div>
    </div>
  );
}

/* ── account setup ──────────────────────────────────────────────────── */

function Arrival({ c }: { c: Customer }) {
  const transport = c.divisions.includes("transport");
  const emailLine = !transport
    ? "Requests and queries by email"
    : c.channel === "api"
      ? c.docket.required
        ? "Dockets and queries by email. Pulse matches each docket to its job."
        : "Queries by email"
      : "Bookings by email, read by the Job Intake Agent";
  return (
    <Card title="How work arrives" style={{ "--i": 1 } as CSSProperties}>
      <ul className="cu-chan">
        <li>
          <SysTag sys="email" />
          <div>
            <b>{emailLine}</b>
            <small>{c.contact.email}</small>
          </div>
        </li>
        <li>
          <SysTag sys="api" />
          <div>
            <b>{c.api === "live" ? "Customer API live" : "No customer API"}</b>
            <small>{c.api === "live" ? "Orders go straight into Eureka. Status simulated in this demo." : "Jobs are not sent by API"}</small>
          </div>
          {c.api === "live" && (
            <Chip tone="ok" dot>
              Live, simulated
            </Chip>
          )}
        </li>
        <li>
          <SysTag sys="portal" />
          <div>
            <b>{c.portal || "No portal"}</b>
            <small>{c.portal ? (c.portal.includes("Total Recall") ? "Box retrievals and collections" : "Customer books and tracks jobs there") : "Nothing booked through a portal"}</small>
          </div>
        </li>
      </ul>
    </Card>
  );
}

function DocketRules({ c }: { c: Customer }) {
  const d = c.docket;
  return (
    <Card title="Docket requirements" meta={d.required ? "Customer's own paperwork travels with the load" : "No customer docket"} style={{ "--i": 2 } as CSSProperties}>
      {d.required ? (
        <dl className="cu-kv">
          <div>
            <dt>Template</dt>
            <dd>{d.template}</dd>
          </div>
          <div>
            <dt>Copies</dt>
            <dd>{plural(d.copies, "copy", "copies")} per load</dd>
          </div>
          <div>
            <dt>Return POD</dt>
            <dd>{d.returnPod ? "Signed copy comes back" : "Not returned"}</dd>
          </div>
        </dl>
      ) : (
        <dl className="cu-kv">
          <div>
            <dt>Proof of delivery</dt>
            <dd>Electronic POD in Eureka</dd>
          </div>
        </dl>
      )}
      {d.note && <p className="cu-note">{d.note}</p>}
    </Card>
  );
}

const BAND_LABEL = { local: "Local", near: "Near", mid: "Mid", far: "Far" } as const;
const BANDS = (["local", "near", "mid", "far"] as const).map((b) => ({
  band: b,
  regions: (Object.keys(BAND) as Region[]).filter((r) => BAND[r] === b),
}));

function PricingBasis({ c, span }: { c: Customer; span?: boolean }) {
  const p = c.pricing;
  const title = p.kind === "quote" ? "Priced by quote" : p.card ? (p.kind === "rate" ? "Agreed rate card" : "Regular template") : "Storage account";
  return (
    <Card title="Pricing basis" meta={title} className={span ? "is-span" : undefined} style={{ "--i": 3 } as CSSProperties}>
      {p.card ? (
        <>
          <table className="cu-rate">
            <thead>
              <tr>
                <th>Band</th>
                <th>Areas</th>
                <th>Per pallet</th>
              </tr>
            </thead>
            <tbody>
              {BANDS.map((b) => (
                <tr key={b.band}>
                  <td>{BAND_LABEL[b.band]}</td>
                  <td>{b.regions.join(", ")}</td>
                  <td>{euro(p.card![b.band])}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Minimum charge per job</td>
                <td>{euro(p.card.min)}</td>
              </tr>
            </tfoot>
          </table>
          <p className="cu-note">{p.note}</p>
        </>
      ) : p.kind === "quote" ? (
        <>
          <p className="cu-basis">Every job is priced by Thomas. There is no rate card or template on file, so Pulse offers comparable jobs as illustration only.</p>
          <p className="cu-note">{p.note}</p>
        </>
      ) : (
        <>
          <p className="cu-basis">No transport rate card on file in Pulse.</p>
          <p className="cu-note">{p.note}</p>
        </>
      )}
    </Card>
  );
}

/* ── connected sections ─────────────────────────────────────────────── */

function JobsSection({ s, c, x }: { s: OpsState; c: Customer; x: CustIndex }) {
  const d = derive(s);
  const tm = useMore(5);
  const rc = useMore(5);
  const head = "minmax(0,.9fr) minmax(0,1.5fr) minmax(0,.9fr) 120px minmax(0,1.4fr)";
  return (
    <Card
      pad={false}
      className="cu-sec"
      title="Jobs"
      meta={plural(x.tomorrow.length, "job") + " tomorrow, " + plural(x.recent.length, "job") + " delivered or out in the last 7 days"}
      actions={
        <Btn size="sm" onClick={() => openOps("Transport", { transportTab: "all" })}>
          Open Transport
        </Btn>
      }
    >
      <h4 className="cu-sub">Tomorrow</h4>
      {x.tomorrow.length ? (
        <div className="ui-table cu-table cu-jobs" style={cols(head)}>
          {tm.cut(x.tomorrow).map((j, i) => {
            const r = d.transport.ready.get(j.id);
            return (
              <div key={j.id} className="ui-tr" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
                <div className="ui-td cu-two">
                  <JobLink job={j} />
                  <small>{j.eurekaId || j.id}</small>
                </div>
                <div className="ui-td cu-two">
                  <span>{placeOneLine(j.delivery)}</span>
                  <small>{j.window || j.region}</small>
                </div>
                <LoadCell job={j} />
                <div className="ui-td">
                  <JobStatusChip status={j.status} />
                </div>
                <div className="ui-td" title={r && !r.ready ? r.reasons.join(", ") : undefined}>
                  {r?.ready ? <Chip tone="ok">Ready for dispatch</Chip> : <span className="cu-warn">{r?.reasons[0] || "Not ready"}</span>}
                </div>
              </div>
            );
          })}
          {tm.more(x.tomorrow.length)}
        </div>
      ) : (
        <p className="cu-none">No jobs booked for tomorrow.</p>
      )}
      <h4 className="cu-sub">Recent</h4>
      {x.recent.length ? (
        <div className="ui-table cu-table cu-jobs" style={cols(head)}>
          {rc.cut(x.recent).map((j, i) => (
            <div key={j.id} className="ui-tr" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
              <div className="ui-td cu-two">
                <JobLink job={j} />
                <small>{j.eurekaId || j.id}</small>
              </div>
              <div className="ui-td cu-two">
                <span>{placeOneLine(j.delivery)}</span>
                <small>{fmtDay(j.date)}{j.recipient ? ", signed by " + j.recipient : ""}</small>
              </div>
              <LoadCell job={j} />
              <div className="ui-td">
                <JobStatusChip status={j.status} />
              </div>
              <div className="ui-td">
                {j.price ? <span className="cu-num">{euro(j.price.amount)} approved</span> : j.status === "delivered" ? <span className="cu-warn">Not priced</span> : <span className="cu-dim">On the road</span>}
              </div>
            </div>
          ))}
          {rc.more(x.recent.length)}
        </div>
      ) : (
        <p className="cu-none">Nothing delivered for {c.short} in the last 7 days.</p>
      )}
    </Card>
  );
}

function LoadCell({ job: j }: { job: Job }) {
  return (
    <div className="ui-td cu-two">
      <span>{plural(j.pallets, "pallet") + (j.extras ? " + extras" : "")}</span>
      <small title={j.extras}>{j.weightKg == null ? "Weight missing" : kg(j.weightKg)}</small>
    </div>
  );
}

function PricingSection({ c, x }: { c: Customer; x: CustIndex }) {
  const more = useMore(5);
  const pricedValue = x.pricedOpen.reduce((t, j) => t + (j.price?.amount || 0), 0);
  const basis = c.pricing.kind === "quote" ? "Priced by quote" : c.pricing.kind === "rate" ? "Agreed rate card" : "Regular template";
  return (
    <Card
      pad={false}
      className="cu-sec"
      title="Pricing"
      meta={basis + ". " + plural(x.unpriced.length, "delivered job") + " awaiting a price"}
      actions={
        <Btn size="sm" onClick={() => openOps("Pricing", { pricingTab: "queue" })}>
          Open Pricing
        </Btn>
      }
    >
      {x.unpriced.length ? (
        <div className="ui-table cu-table" style={cols("minmax(0,1fr) minmax(0,1.3fr) auto")}>
          {more.cut(x.unpriced).map((j, i) => {
            const agreed = !j.irregular ? rateFor(c, j.region, j.pallets) : null;
            return (
              <div key={j.id} className="ui-tr" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
                <div className="ui-td cu-two">
                  <JobLink job={j} />
                  <small>Delivered {fmtDay(j.date).toLowerCase()}</small>
                </div>
                <div className="ui-td cu-two">
                  <span>{agreed != null ? (c.pricing.kind === "rate" ? "Agreed rate " : "Template ") + euro(agreed) : "Priced by hand"}</span>
                  <small>{j.irregular ? (j.extras ? "Irregular load with extra pieces" : "Irregular load") : j.region}</small>
                </div>
                <div className="ui-td is-end">
                  <Btn size="sm" variant={j.irregular ? "primary" : "secondary"} onClick={() => openOps("Pricing", { pricingTab: j.irregular ? "queue" : "batch", pricingJob: j.id })}>
                    Price
                  </Btn>
                </div>
              </div>
            );
          })}
          {more.more(x.unpriced.length)}
        </div>
      ) : (
        <p className="cu-none">Nothing awaiting a price.</p>
      )}
      <div className="cu-foot">
        <span>
          Priced, not yet posted to Sage: <b>{plural(x.pricedOpen.length, "job")}</b>, <b className="cu-num">{euro(pricedValue)}</b> approved
        </span>
        <Btn size="sm" variant="ghost" onClick={() => openOps("Finance", { financeTab: "readiness" })}>
          Open Finance
        </Btn>
      </div>
    </Card>
  );
}

const POD_STAGE: Record<string, [Tone, string, string]> = {
  awaiting: ["warn", "Signed docket not back", "Chase POD"],
  scanned: ["info", "Scanned, needs a check", "Check POD"],
  exception: ["bad", "POD exception", "Resolve"],
};

function DocsSection({ s, x }: { s: OpsState; x: CustIndex }) {
  const more = useMore(6);
  type Row = { key: string; job: Job; tone: Tone; label: string; detail: string; action: string; run: () => void };
  const rows: Row[] = [
    ...x.docketsMissing.map((j): Row => {
      const ib = s.inbound.find((i) => i.matchJobId === j.id && (i.state === "new" || i.state === "draft"));
      return {
        key: "dk" + j.id, job: j, tone: "warn", label: "Customer docket not received", detail: "For " + fmtDay(j.date).toLowerCase() + (ib ? ". Docket email waiting to be matched" : ""),
        action: ib ? "Match docket" : "Open",
        run: () => (ib ? openOps("Transport", { transportTab: "intake", inboundId: ib.id }) : openOps("Transport", { transportTab: "exceptions" })),
      };
    }),
    ...x.podsOut.map(({ pod, job }): Row => {
      const [tone, label, action] = POD_STAGE[pod.stage] || ["neutral", pod.stage, "Open"];
      return {
        key: pod.id, job, tone, label, detail: pod.exception || "Delivered " + fmtDay(job.date).toLowerCase() + (pod.kind === "paper" ? ", paper POD" : ""),
        action, run: () => openOps("POD", { podId: pod.id, podTab: podTabOf(pod.stage), podQuery: "" }),
      };
    }),
  ];
  return (
    <Card
      pad={false}
      className="cu-sec"
      title="Outstanding documents"
      meta={plural(x.podsOut.length, "POD") + " outstanding, " + plural(x.docketsMissing.length, "docket") + " missing"}
      actions={
        <Btn size="sm" onClick={() => openOps("POD", { podTab: "awaiting" })}>
          Open POD
        </Btn>
      }
    >
      {rows.length ? (
        <div className="ui-table cu-table" style={cols("minmax(0,.9fr) minmax(0,1.6fr) auto")}>
          {more.cut(rows).map((r, i) => (
            <div key={r.key} className="ui-tr" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
              <div className="ui-td cu-two">
                <JobLink job={r.job} />
                <small>{r.job.delivery.town}</small>
              </div>
              <div className="ui-td cu-two">
                <span>
                  <Chip tone={r.tone} dot>
                    {r.label}
                  </Chip>
                </span>
                <small title={r.detail}>{r.detail}</small>
              </div>
              <div className="ui-td is-end">
                <Btn size="sm" onClick={r.run}>
                  {r.action}
                </Btn>
              </div>
            </div>
          ))}
          {more.more(rows.length)}
        </div>
      ) : (
        <p className="cu-none">No PODs or dockets outstanding.</p>
      )}
    </Card>
  );
}

const ORDER_LABEL: Record<WhOrder["status"], [Tone, string]> = {
  scheduled: ["neutral", "Scheduled"], arrived: ["info", "Arrived"], receiving: ["info", "Receiving"], received: ["ok", "Received"],
  picking: ["info", "Picking"], packed: ["accent", "Packed"], loaded: ["accent", "Loaded"], dispatched: ["ok", "Dispatched"],
};
const SEV_TONE: Record<WhException["severity"], Tone> = { high: "bad", medium: "warn", low: "neutral" };

function WarehouseSection({ x }: { x: CustIndex }) {
  const zones = Object.entries(x.zones).map(([z, k]) => z + " " + num(k || 0)).join(", ");
  const sys = x.stockSystem || "navitas";
  return (
    <Card
      pad={false}
      className="cu-sec"
      title="Warehouse"
      meta={plural(x.orders.length, "open order") + ", " + plural(x.whEx.length, "open exception")}
      actions={
        <Btn size="sm" onClick={() => openOps("Warehousing", { whTab: "overview" })}>
          Open Warehousing
        </Btn>
      }
    >
      <div className="cu-strip">
        <div>
          <b className="cu-num">{num(x.stock)}</b>
          <span>pallets stored{zones ? ": " + zones : ""}</span>
        </div>
        <SysTag sys={sys} />
      </div>
      {x.orders.length > 0 && (
        <div className="ui-table cu-table" style={cols("minmax(0,1.1fr) minmax(0,1fr) 108px auto")}>
          {x.orders.map((o, i) => (
            <div key={o.id} className="ui-tr" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
              <div className="ui-td cu-two">
                <span className="cu-strong">{o.ref}</span>
                <small>
                  {o.kind === "in" ? "Goods in" : "Goods out"}, {o.id}
                </small>
              </div>
              <div className="ui-td cu-two">
                <span>{plural(o.pallets, "pallet")}</span>
                <small>Due {when(o.due)}</small>
              </div>
              <div className="ui-td">
                <Chip tone={ORDER_LABEL[o.status][0]} dot>
                  {ORDER_LABEL[o.status][1]}
                </Chip>
              </div>
              <div className="ui-td is-end">
                <Btn size="sm" onClick={() => openOps("Warehousing", { whTab: o.kind === "in" ? "in" : "out", whFocus: o.id })}>
                  Open
                </Btn>
              </div>
            </div>
          ))}
        </div>
      )}
      {x.whEx.length > 0 && (
        <div className="ui-table cu-table" style={cols("minmax(0,2fr) 96px auto")}>
          {x.whEx.map((e, i) => (
            <div key={e.id} className="ui-tr" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
              <div className="ui-td cu-two">
                <span className="cu-strong">{e.title}</span>
                <small>
                  {e.id}
                  {e.assignee ? ", with " + e.assignee : ", unassigned"}
                </small>
              </div>
              <div className="ui-td">
                <Chip tone={SEV_TONE[e.severity]} dot>
                  {e.severity === "high" ? "High" : e.severity === "medium" ? "Medium" : "Low"}
                </Chip>
              </div>
              <div className="ui-td is-end">
                <Btn size="sm" variant={e.state === "open" ? "primary" : "secondary"} onClick={() => openOps("Warehousing", { whTab: "exceptions", whFocus: e.id })}>
                  {e.state === "open" ? "Assign" : "Open"}
                </Btn>
              </div>
            </div>
          ))}
        </div>
      )}
      {!x.orders.length && !x.whEx.length && <p className="cu-none">No open goods in or out, and no exceptions.</p>}
    </Card>
  );
}

const REQ_KIND: Record<StoreRequest["kind"], string> = { retrieval: "Retrieval", collection: "Collection", return: "Return", intake: "Intake" };
const REQ_STATE: Record<StoreRequest["state"], [Tone, string]> = { open: ["warn", "Open"], assigned: ["info", "Assigned"], "in-progress": ["info", "In progress"], done: ["ok", "Done"] };

function StorageSection({ s, c, x }: { s: OpsState; c: Customer; x: CustIndex }) {
  const out = s.boxes.filter((b) => b.customerId === c.id && (b.status === "retrieved" || b.status === "dispatched")).length;
  return (
    <Card
      pad={false}
      className="cu-sec"
      title="Document storage"
      meta={plural(x.requests.length, "open request")}
      actions={
        <Btn size="sm" onClick={() => openOps("Storage", { storageTab: "requests" })}>
          Open Document storage
        </Btn>
      }
    >
      <div className="cu-strip">
        <div>
          <b className="cu-num">{num(c.boxesHeld || 0)}</b>
          <span>boxes held{out ? ", " + plural(out, "box", "boxes") + " out of the store" : ""}</span>
        </div>
        <SysTag sys="totalrecall" />
      </div>
      {x.requests.length ? (
        <div className="ui-table cu-table" style={cols("minmax(0,1.2fr) minmax(0,1fr) 112px auto")}>
          {x.requests.map((r, i) => (
            <div key={r.id} className="ui-tr" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
              <div className="ui-td cu-two">
                <span className="cu-strong">
                  {REQ_KIND[r.kind]}, {plural(r.boxes, "box", "boxes")}
                </span>
                <small>
                  {r.id}, via {r.via}
                </small>
              </div>
              <div className="ui-td cu-two">
                <span>Due {when(r.dueBy)}</span>
                <small>{r.urgency === "urgent" ? "Urgent" : r.assignee ? "With " + r.assignee : "Not assigned"}</small>
              </div>
              <div className="ui-td">
                <Chip tone={r.urgency === "urgent" && r.state === "open" ? "bad" : REQ_STATE[r.state][0]} dot>
                  {REQ_STATE[r.state][1]}
                </Chip>
              </div>
              <div className="ui-td is-end">
                <Btn size="sm" variant={r.state === "open" ? "primary" : "secondary"} onClick={() => openOps("Storage", { storageTab: storageTabOf(r), requestId: r.id })}>
                  {r.state === "open" ? "Assign" : "Open"}
                </Btn>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="cu-none">No open requests.</p>
      )}
    </Card>
  );
}

const INBOUND_STATE: Record<Inbound["state"], [Tone, string]> = {
  new: ["warn", "New"], draft: ["info", "Drafted"], matched: ["ok", "Matched to job"], booked: ["ok", "Booked"],
  exception: ["warn", "Held"], duplicate: ["neutral", "Duplicate filed"], done: ["neutral", "Done"],
};

type CommItem =
  | { kind: "inbound"; at: string; item: Inbound }
  | { kind: "event"; at: string; item: OpsEvent };

function CommsSection({ s, c, x }: { s: OpsState; c: Customer; x: CustIndex }) {
  const more = useMore(8);
  const items: CommItem[] = [
    ...x.inbound.map((i): CommItem => ({ kind: "inbound", at: i.receivedAt, item: i })),
    ...eventsFor(s, c, x).map((e): CommItem => ({ kind: "event", at: e.at, item: e })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const open = (ref: NonNullable<OpsEvent["ref"]>) => {
    const t = refTarget(s, ref);
    if ("job" in t) setUi({ jobId: t.job });
    else if (t.page === "Customers") setUi(t.ui);
    else openOps(t.page, t.ui);
  };
  return (
    <Card pad={false} className="cu-sec" title="Communications" meta={(x.inbound.length ? plural(x.inbound.length, "inbound message") + " and the Activity" : "Activity") + " about " + c.short + ", newest first"}>
      {items.length ? (
        <div className="ui-table cu-table cu-comms" style={cols("96px 112px minmax(0,1fr) auto")}>
          {more.cut(items).map((it, i) => {
            if (it.kind === "inbound") {
              const ib = it.item;
              const [tone, label] = INBOUND_STATE[ib.state];
              return (
                <div key={ib.id} className="ui-tr" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
                  <div className="ui-td cu-time">{fmtStamp(ib.receivedAt)}</div>
                  <div className="ui-td">
                    <SysTag sys={ib.kind === "api" ? "api" : "email"} />
                  </div>
                  <div className="ui-td cu-two">
                    <span className="cu-strong" title={ib.subject}>
                      {ib.subject}
                    </span>
                    <small>
                      From {ib.from}
                      {ib.attachments.length ? ", " + plural(ib.attachments.length, "attachment") : ""}
                      {ib.asked ? ". Reply prepared, simulated, not sent" : ""}
                    </small>
                  </div>
                  <div className="ui-td is-end cu-act">
                    <Chip tone={tone}>{label}</Chip>
                    <Btn size="sm" variant="ghost" onClick={() => openOps("Transport", { transportTab: "intake", inboundId: ib.id })}>
                      Open
                    </Btn>
                  </div>
                </div>
              );
            }
            const e = it.item;
            return (
              <div key={e.id} className="ui-tr" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
                <div className="ui-td cu-time">{fmtStamp(e.at)}</div>
                <div className="ui-td">
                  <SysTag sys={e.sys} />
                </div>
                <div className="ui-td cu-two">
                  <span title={e.text}>{e.text}</span>
                  <small>
                    {e.actor}
                    {e.kind === "agent" ? ", agent" : e.kind === "system" ? ", system" : ""}
                    {e.simulated ? ". Simulated" : ""}
                  </small>
                </div>
                <div className="ui-td is-end cu-act">
                  {e.ref && (
                    <Btn size="sm" variant="ghost" onClick={() => open(e.ref!)}>
                      Open
                    </Btn>
                  )}
                </div>
              </div>
            );
          })}
          {more.more(items.length)}
        </div>
      ) : (
        <p className="cu-none">No messages or activity for {c.short} yet.</p>
      )}
      <div className="cu-foot">
        <SimNote>Emails and portal requests are demo records. Nothing is sent from this page.</SimNote>
      </div>
    </Card>
  );
}
