/* Shared parts for the Cappoquin operational pages: system tags, status chips, the paper docket
   preview, the email view, the job drawer every page can open, and a small toast. Styles in
   src/styles/ops.css (prefix op-). Everything here reads the ops store; nothing is live. */

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Btn, Chip, Drawer, type Tone } from "../../../components/ui";
import { useOps, setUi, openOps } from "../../../ops/store";
import { readiness, printLabel } from "../../../ops/derive";
import { fmtDay, fmtStamp, fmtTime, kg, euro } from "../../../ops/time";
import type { Customer, Inbound, Job, OpsState, Place, PodState, PrintState, SystemId, JobStatus } from "../../../ops/types";
import "../../../styles/ops.css";

const cls = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/* ── systems ──────────────────────────────────────────────────────────── */

export const SYS_LABEL: Record<SystemId, string> = {
  eureka: "Eureka",
  email: "Email",
  navitas: "Navitas",
  totalrecall: "Total Recall",
  sage: "Sage",
  print: "Print queue",
  api: "Customer API",
  portal: "Customer portal",
  pulse: "Pulse",
  tracking: "Tracking",
};

/** A small tag naming the system a value or action belongs to. Every one is simulated in the demo. */
export function SysTag({ sys, children }: { sys: SystemId; children?: ReactNode }) {
  return (
    <span className={cls("op-sys", "is-" + sys)} title={SYS_LABEL[sys] + " (simulated in this demo)"}>
      <i aria-hidden="true" />
      {children ?? SYS_LABEL[sys]}
    </span>
  );
}

/** The line under any action that would touch a real system. */
export function SimNote({ children }: { children: ReactNode }) {
  return <p className="op-sim">{children}</p>;
}

/* ── status chips ─────────────────────────────────────────────────────── */

const JOB_TONE: Record<JobStatus, [Tone, string]> = {
  review: ["warn", "In review"],
  booked: ["info", "Booked"],
  planned: ["accent", "On a run"],
  out: ["info", "Out for delivery"],
  delivered: ["ok", "Delivered"],
};
export const JobStatusChip = ({ status }: { status: JobStatus }) => (
  <Chip tone={JOB_TONE[status][0]} dot>
    {JOB_TONE[status][1]}
  </Chip>
);

const PRINT_TONE: Record<PrintState, Tone> = { none: "neutral", prepared: "info", requested: "warn", printed: "ok" };
export const PrintChip = ({ state }: { state: PrintState }) => (
  <Chip tone={PRINT_TONE[state]} dot>
    {printLabel(state)}
  </Chip>
);

const POD_TONE: Record<PodState, [Tone, string]> = {
  na: ["neutral", "No POD needed"],
  awaiting: ["warn", "POD awaiting"],
  received: ["info", "POD received"],
  attached: ["ok", "POD attached"],
  exception: ["bad", "POD exception"],
};
export const PodChip = ({ state }: { state: PodState }) => (
  <Chip tone={POD_TONE[state][0]} dot>
    {POD_TONE[state][1]}
  </Chip>
);

/* ── small helpers ────────────────────────────────────────────────────── */

export const placeOneLine = (p: Place) => [p.name, p.town].filter(Boolean).join(", ");
export const placeLines = (p: Place) => [p.name, p.line, p.town + ", Co. " + p.county, p.eircode].filter(Boolean) as string[];
export const custOf = (s: OpsState, id: string): Customer | undefined => s.customers.find((c) => c.id === id);
export const loadLine = (j: Job) =>
  j.pallets + (j.pallets === 1 ? " pallet" : " pallets") + (j.extras ? " + " + j.extras : "") + " · " + (j.weightKg == null ? "weight missing" : kg(j.weightKg));

/** Label and value pairs in a tidy two-column grid. */
export function Facts({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <dl className="op-facts">
      {rows.map(([k, v], i) => (
        <div key={i}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ── toast ────────────────────────────────────────────────────────────── */

type ToastItem = { id: number; text: ReactNode; sub?: ReactNode };
let toasts: ToastItem[] = [];
let tid = 1;
const tl = new Set<() => void>();
const emit = () => tl.forEach((l) => l());
/** Show a short confirmation at the bottom of the page. */
export function toast(text: ReactNode, sub?: ReactNode) {
  const id = tid++;
  toasts = toasts.concat({ id, text, sub }).slice(-3);
  emit();
  window.setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 4200);
}
const subT = (l: () => void) => {
  tl.add(l);
  return () => {
    tl.delete(l);
  };
};
/** Render once per page. */
export function Toaster() {
  const list = useSyncExternalStore(subT, () => toasts, () => toasts);
  if (!list.length) return null;
  return createPortal(
    <div className="op-toasts" role="status" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className="op-toast">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m5 12.5 4.2 4.2L19 7" />
          </svg>
          <div>
            <b>{t.text}</b>
            {t.sub && <span>{t.sub}</span>}
          </div>
        </div>
      ))}
    </div>,
    document.querySelector("[data-theme]") || document.body,
  );
}

/* ── paper docket ─────────────────────────────────────────────────────── */

export type DocketCopy = "original" | "customer" | "return";
const COPY_LABEL: Record<DocketCopy, string> = {
  original: "Original, as received",
  customer: "Customer copy",
  return: "Return copy (POD)",
};

/** A customer delivery docket drawn as paper. Marked DEMO: never a real document. */
export function DocketPaper({ job, customer, copy = "original", signed, compact }: {
  job: Job;
  customer?: Customer;
  copy?: DocketCopy;
  signed?: { recipient: string; signedAt: string; condition?: string };
  compact?: boolean;
}) {
  return (
    <article className={cls("op-paper", compact && "is-compact")} aria-label={"Docket " + job.ref + ", " + COPY_LABEL[copy]}>
      <span className="op-paper-demo" aria-hidden="true">
        DEMO
      </span>
      <header>
        <div>
          <b>{customer?.name || "Customer"}</b>
          <small>{customer?.docket.template || "Delivery docket"}</small>
        </div>
        <div className="op-paper-copy">{COPY_LABEL[copy]}</div>
      </header>
      <div className="op-paper-grid">
        <div>
          <small>Docket ref</small>
          <b>{job.ref}</b>
        </div>
        <div>
          <small>Delivery date</small>
          <b>{fmtDay(job.date)}</b>
        </div>
        <div>
          <small>Carrier</small>
          <b>Cappoquin Logistics</b>
        </div>
        <div>
          <small>Carrier job</small>
          <b>{job.eurekaId || job.id}</b>
        </div>
      </div>
      <div className="op-paper-two">
        <div>
          <small>From</small>
          {placeLines(job.collection).map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
        <div>
          <small>Deliver to</small>
          {placeLines(job.delivery).map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
      </div>
      <table className="op-paper-lines">
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Weight</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Pallets{job.dims ? " (" + job.dims + ")" : ""}</td>
            <td>{job.pallets}</td>
            <td>{job.weightKg == null ? "Not stated" : kg(job.weightKg - (job.extraKg || 0))}</td>
          </tr>
          {job.extras && (
            <tr>
              <td>{job.extras}</td>
              <td>1</td>
              <td>{job.extraKg ? kg(job.extraKg) : "Incl."}</td>
            </tr>
          )}
        </tbody>
      </table>
      {job.instructions && <p className="op-paper-note">{job.instructions}</p>}
      <footer>
        <div>
          <small>Received by (print name)</small>
          <span className="op-paper-line">{signed ? <em className="op-paper-hand">{signed.recipient}</em> : null}</span>
        </div>
        <div>
          <small>Signature</small>
          <span className="op-paper-line">{signed ? <em className="op-paper-sig">{signed.recipient.split(" ")[0]}</em> : null}</span>
        </div>
        <div>
          <small>Date and time</small>
          <span className="op-paper-line">{signed ? <em className="op-paper-hand">{fmtStamp(signed.signedAt)}</em> : null}</span>
        </div>
      </footer>
      {signed && <p className="op-paper-demo-note">Demo signature for illustration. The real POD is the driver's returned paper copy.</p>}
    </article>
  );
}

/* ── email view ───────────────────────────────────────────────────────── */

export function EmailView({ inbound, customer, onOpenAttachment, activeAttachment }: {
  inbound: Inbound;
  customer?: Customer;
  onOpenAttachment?: (id: string) => void;
  activeAttachment?: string | null;
}) {
  return (
    <article className="op-mail">
      <header>
        <h2>{inbound.subject}</h2>
        <div className="op-mail-from">
          <b>{inbound.from}</b>
          {inbound.fromEmail && <span>&lt;{inbound.fromEmail}&gt;</span>}
          <time>{fmtStamp(inbound.receivedAt)}</time>
        </div>
        <div className="op-mail-to">
          To {inbound.to || "transport@cappoquinlogistics.example"} · {customer?.name}
        </div>
      </header>
      <div className="op-mail-body">
        {inbound.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {inbound.attachments.length > 0 && (
        <div className="op-mail-atts">
          {inbound.attachments.map((a) => (
            <button
              key={a.id}
              type="button"
              className={cls("op-att", activeAttachment === a.id && "is-on")}
              onClick={() => onOpenAttachment?.(a.id)}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6.4 3.6h8l4.2 4.2v11a1.6 1.6 0 0 1-1.6 1.6H6.4a1.6 1.6 0 0 1-1.6-1.6V5.2a1.6 1.6 0 0 1 1.6-1.6Z M14 3.8v4.4h4.4" />
              </svg>
              <span>
                <b>{a.name}</b>
                <small>
                  {a.kind === "docket" ? "Customer docket" : a.kind.toUpperCase()} · {a.pages} {a.pages === 1 ? "page" : "pages"}
                </small>
              </span>
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

/* ── job drawer: any page opens a job with setUi({jobId}) ─────────────── */

export function JobDrawer() {
  const s = useOps();
  const job = s.ui.jobId ? s.jobs.find((j) => j.id === s.ui.jobId) : undefined;
  const [tab, setTab] = useState<"detail" | "docket">("detail");
  useEffect(() => setTab("detail"), [s.ui.jobId]);
  if (!job) return null;
  const c = custOf(s, job.customerId);
  const route = job.routeId ? s.routes.find((r) => r.id === job.routeId) : undefined;
  const r = job.status === "booked" || job.status === "planned" ? readiness(job, s) : null;
  const close = () => setUi({ jobId: null });
  return (
    <Drawer
      open
      onClose={close}
      width={600}
      title={job.ref + " · " + (c?.short || "")}
      sub={
        <>
          {job.id}
          {job.eurekaId ? " · Eureka " + job.eurekaId : ""} · {fmtDay(job.date)}
        </>
      }
      actions={
        job.docs.required ? (
          <Btn size="sm" onClick={() => setTab(tab === "detail" ? "docket" : "detail")}>
            {tab === "detail" ? "View docket" : "Job details"}
          </Btn>
        ) : undefined
      }
    >
      {tab === "docket" ? (
        <DocketPaper job={job} customer={c} copy="original" />
      ) : (
        <div className="op-jd">
          <div className="op-jd-chips">
            <JobStatusChip status={job.status} />
            {job.docs.required && <PrintChip state={job.docs.print} />}
            {job.pod !== "na" && <PodChip state={job.pod} />}
            {job.price ? <Chip tone="ok">Priced {euro(job.price.amount)}</Chip> : job.status === "delivered" ? <Chip tone="warn">Awaiting price</Chip> : null}
          </div>
          {r && !r.ready && (
            <div className="op-jd-hold">
              <b>Not ready for dispatch</b>
              <ul>
                {r.reasons.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}
          <Facts
            rows={[
              ["Customer", c?.name],
              ["Customer reference", job.ref],
              ["Source", job.source === "api" ? "Customer API" : job.source === "portal" ? "Customer portal" : "Email"],
              ["Collection", placeLines(job.collection).join(", ")],
              ["Delivery", placeLines(job.delivery).join(", ")],
              ["Requested", fmtDay(job.date) + (job.window ? " · " + job.window : "")],
              ["Load", loadLine(job)],
              ["Instructions", job.instructions || "None"],
              ["Run", route ? route.code + " · " + route.name + " · departs " + route.depart : "Not on a run"],
              ["Docket", job.docs.required ? job.docs.copies + " copies, " + (job.docs.original ? "original received" : "original not received") : "Not required"],
              ...(job.recipient ? ([["Received by", job.recipient + (job.deliveredAt ? " · " + fmtStamp(job.deliveredAt) : "")]] as [ReactNode, ReactNode][]) : []),
            ]}
          />
          <h3 className="op-jd-h">History</h3>
          <ol className="op-timeline">
            {job.history
              .slice()
              .reverse()
              .map((e, i) => (
                <li key={i}>
                  <time>{fmtStamp(e.at)}</time>
                  <span>
                    {e.text}
                    {e.by ? <small> · {e.by}</small> : null}
                  </span>
                  <SysTag sys={e.sys} />
                </li>
              ))}
          </ol>
          <div className="op-jd-links">
            {(job.status === "booked" || job.status === "planned") && (
              <Btn size="sm" onClick={() => { close(); openOps("Dispatch", { dispatchRoute: job.routeId || null }); }}>
                Open in Dispatch
              </Btn>
            )}
            {job.status === "delivered" && !job.price && (
              <Btn size="sm" onClick={() => { close(); openOps("Pricing", { pricingTab: "queue", pricingJob: job.id }); }}>
                Price this job
              </Btn>
            )}
            {job.podId && (
              <Btn size="sm" onClick={() => { close(); openOps("POD", { podId: job.podId!, podQuery: job.ref }); }}>
                Open POD
              </Btn>
            )}
            <Btn size="sm" variant="ghost" onClick={() => { close(); openOps("Customers", { customerId: job.customerId }); }}>
              Customer record
            </Btn>
          </div>
        </div>
      )}
    </Drawer>
  );
}

/** A clickable job reference that opens the job drawer. */
export function JobLink({ job, children }: { job: Job; children?: ReactNode }) {
  return (
    <button type="button" className="op-link" onClick={() => setUi({ jobId: job.id })}>
      {children ?? job.ref}
    </button>
  );
}

/** "08:14" or "Thu 3 Dec" depending on how far back. */
export const when = (iso: string) => {
  const d = new Date(iso);
  const t = new Date();
  return d.toDateString() === t.toDateString() ? fmtTime(iso) : fmtStamp(iso);
};
