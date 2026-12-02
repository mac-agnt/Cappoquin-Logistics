/* The three list tabs of Transport: All jobs (today and tomorrow, or search across every job),
   the Review queue (drafts waiting for a person) and Exceptions (intake holds and tomorrow's
   jobs that are not ready). Every row opens the job drawer or the draft in Job intake. */

import { useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Btn, Card, Chip, Empty, IconBtn, Menu, SearchField, SectionHead, type MenuItem } from "../../../../components/ui";
import { useOps, setUi, openOps, rejectDraft, markRead } from "../../../../ops/store";
import { derive, searchJobs } from "../../../../ops/derive";
import { fmtDay, kg } from "../../../../ops/time";
import type { Inbound, Job, JobStatus, OpsState } from "../../../../ops/types";
import { JobStatusChip, custOf, toast, when } from "../kit";
import { I, StatusChip, agoText, blockersOf, cls, inboundStatus, openDrafts, plural } from "./parts";

const rowKeys = (fn: () => void) => (e: ReactKeyboardEvent<HTMLDivElement>) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fn();
  }
};
const cols = (c: string) => ({ ["--cols" as string]: c }) as CSSProperties;
const openIntake = (inboundId: string) => {
  setUi({ transportTab: "intake", inboundId });
  markRead(inboundId);
};

/* ── All jobs ─────────────────────────────────────────────────────────── */

const SOURCES: { id: Job["source"] | "all"; label: string }[] = [
  { id: "all", label: "All sources" },
  { id: "email", label: "Email" },
  { id: "api", label: "API" },
  { id: "portal", label: "Portal" },
];
const STATUSES: { id: JobStatus | "all"; label: string }[] = [
  { id: "all", label: "All statuses" },
  { id: "booked", label: "Booked" },
  { id: "planned", label: "On a run" },
  { id: "out", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
];
const SOURCE_LABEL: Record<Job["source"], string> = { email: "Email", api: "API", portal: "Portal" };
const PAGE = 100;

export function AllJobs() {
  const s = useOps();
  const d = derive(s);
  const [q, setQ] = useState("");
  const [src, setSrc] = useState<Job["source"] | "all">("all");
  const [st, setSt] = useState<JobStatus | "all">("all");
  const [cust, setCust] = useState<string>("all");
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [q, src, st, cust]);

  const searching = q.trim().length > 0;
  const base = useMemo(
    () => (searching ? searchJobs(s, q) : s.jobs.filter((j) => j.date === d.today || j.date === d.tomorrow)),
    [s, q, searching, d.today, d.tomorrow],
  );
  const rows = useMemo(
    () =>
      base
        .filter((j) => (src === "all" || j.source === src) && (st === "all" || j.status === st) && (cust === "all" || j.customerId === cust))
        .sort((a, b) => b.date.localeCompare(a.date) || b.receivedAt.localeCompare(a.receivedAt)),
    [base, src, st, cust],
  );
  const customers = useMemo(
    () => s.customers.filter((c) => c.divisions.includes("transport")).sort((a, b) => a.short.localeCompare(b.short)),
    [s.customers],
  );
  const filtered = src !== "all" || st !== "all" || cust !== "all";
  const count = (fn: (j: Job) => boolean) => base.filter(fn).length;

  const filterMenu = (label: string, value: string, items: { id: string; label: string; n?: number }[], set: (id: string) => void): ReactNode => (
    <Menu
      label={label}
      items={items.map<MenuItem>((it) => ({
        label: it.label + (it.n != null ? " (" + it.n.toLocaleString("en-IE") + ")" : ""),
        icon: it.id === value ? <I d="check" size={13} w={2.4} /> : <span />,
        onSelect: () => set(it.id),
      }))}
      trigger={(open, toggle) => (
        <Btn size="sm" on={value !== "all"} aria-expanded={open} onClick={toggle}>
          {label}: {items.find((x) => x.id === value)?.label.replace(/^All .*/, "All")}
          <I d="chevron" size={12} w={2.2} />
        </Btn>
      )}
    />
  );

  const shown = rows.slice(0, limit);
  return (
    <Card pad={false} className="tr-jobs">
      <div className="tr-toolbar">
        <div className="tr-search">
          <SearchField value={q} onChange={setQ} placeholder="Search all jobs: ref, PJ, Eureka, town" />
        </div>
        {filterMenu("Source", src, SOURCES.map((x) => ({ ...x, n: x.id === "all" ? undefined : count((j) => j.source === x.id) })), (id) => setSrc(id as Job["source"] | "all"))}
        {filterMenu("Status", st, STATUSES.map((x) => ({ ...x, n: x.id === "all" ? undefined : count((j) => j.status === x.id) })), (id) => setSt(id as JobStatus | "all"))}
        {filterMenu("Customer", cust, [{ id: "all", label: "All customers" }, ...customers.map((c) => ({ id: c.id, label: c.short, n: count((j) => j.customerId === c.id) }))], setCust)}
        {filtered && (
          <Btn size="sm" variant="ghost" onClick={() => { setSrc("all"); setSt("all"); setCust("all"); }}>
            Clear filters
          </Btn>
        )}
        <span className="ui-spacer" />
        <span className="tr-count">
          {searching ? plural(rows.length, "match", "matches") + " across all jobs" : plural(rows.length, "job") + " today and tomorrow"}
        </span>
      </div>
      {shown.length ? (
        <div className="ui-table tr-jobs-table" style={cols("minmax(0,1fr) minmax(0,1fr) minmax(0,1.35fr) 84px 82px 92px 62px 132px")}>
          <div className="ui-tr is-head">
            <span className="ui-td">Job</span>
            <span className="ui-td tr-c-cust">Customer</span>
            <span className="ui-td">Delivery</span>
            <span className="ui-td">Date</span>
            <span className="ui-td is-num">Pallets</span>
            <span className="ui-td is-num">Weight</span>
            <span className="ui-td tr-c-src">Source</span>
            <span className="ui-td">Status</span>
          </div>
          {shown.map((j, i) => (
            <JobRow key={j.id} j={j} s={s} i={i} />
          ))}
        </div>
      ) : (
        <Empty
          icon={<I d="doc" size={18} />}
          title={searching ? "No job matches “" + q.trim() + "”" : "No jobs match these filters"}
          sub={searching ? "Search reads references, PJ and Eureka numbers, towns, recipients and dates." : "Clear a filter to see more."}
          action={filtered ? <Btn size="sm" onClick={() => { setSrc("all"); setSt("all"); setCust("all"); }}>Clear filters</Btn> : undefined}
        />
      )}
      {rows.length > shown.length && (
        <div className="tr-more">
          <span>
            Showing {shown.length.toLocaleString("en-IE")} of {rows.length.toLocaleString("en-IE")}
          </span>
          <Btn size="sm" onClick={() => setLimit((n) => n + PAGE)}>
            Show {Math.min(PAGE, rows.length - shown.length)} more
          </Btn>
        </div>
      )}
    </Card>
  );
}

function JobRow({ j, s, i }: { j: Job; s: OpsState; i: number }) {
  const c = custOf(s, j.customerId);
  const open = () => setUi({ jobId: j.id });
  return (
    <div
      className={cls("ui-tr is-click", s.ui.jobId === j.id && "is-selected")}
      style={{ ["--i" as string]: Math.min(i, 14) }}
      role="button"
      tabIndex={0}
      aria-label={"Open " + j.ref}
      onClick={open}
      onKeyDown={rowKeys(open)}
    >
      <span className="ui-td tr-two">
        <b>{j.ref}</b>
        <small>
          {j.id}
          {j.eurekaId ? ", " + j.eurekaId : ""}
        </small>
      </span>
      <span className="ui-td tr-c-cust">{c?.short}</span>
      <span className="ui-td tr-two">
        <b>{j.delivery.name}</b>
        <small>{j.delivery.town}</small>
      </span>
      <span className="ui-td">{fmtDay(j.date)}</span>
      <span className="ui-td is-num">{j.pallets}</span>
      <span className={cls("ui-td is-num", j.weightKg == null && "tr-bad")}>{j.weightKg == null ? "Missing" : kg(j.weightKg)}</span>
      <span className="ui-td tr-c-src">{SOURCE_LABEL[j.source]}</span>
      <span className="ui-td">
        <JobStatusChip status={j.status} />
      </span>
    </div>
  );
}

/* ── Review queue ─────────────────────────────────────────────────────── */

export function ReviewQueue() {
  const s = useOps();
  const d = derive(s);
  const drafts = openDrafts(s, d.transport.drafts);
  const unread = s.inbound
    .filter((i) => i.kind === "email" && i.state === "new")
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  return (
    <>
      <SectionHead title="Drafts in review" meta={plural(drafts.length, "draft") + " waiting for a person"} />
      <Card pad={false}>
        {drafts.length ? (
          <div className="ui-table" style={cols("minmax(0,1.2fr) minmax(0,1.6fr) 84px 168px auto")}>
            <div className="ui-tr is-head">
              <span className="ui-td">Draft</span>
              <span className="ui-td">From the email</span>
              <span className="ui-td">Read</span>
              <span className="ui-td">State</span>
              <span className="ui-td" />
            </div>
            {drafts.map((dr, i) => {
              const ib = s.inbound.find((x) => x.id === dr.inboundId);
              const c = custOf(s, dr.customerId);
              const ref = dr.fields.find((f) => f.key === "ref")?.value || "";
              const blockers = blockersOf(dr);
              const dup = dr.issues.some((x) => x.key === "duplicate");
              return (
                <div key={dr.id} className="ui-tr" style={{ ["--i" as string]: i }}>
                  <span className="ui-td tr-two">
                    <b>{ref}</b>
                    <small>
                      {c?.short}, {dr.id}
                    </small>
                  </span>
                  <span className="ui-td tr-two">
                    <b>{ib?.subject}</b>
                    <small>{ib?.from}</small>
                  </span>
                  <span className="ui-td tr-dim">{agoText(dr.createdAt)}</span>
                  <span className="ui-td">
                    {ib && dup ? (
                      <StatusChip ib={ib} />
                    ) : blockers.length ? (
                      <Chip tone="bad" dot>
                        Held: {(dr.fields.find((f) => f.key === blockers[0].key)?.label || "a check").toLowerCase()} missing
                      </Chip>
                    ) : (
                      <Chip tone="ok" dot>
                        Ready to approve
                      </Chip>
                    )}
                  </span>
                  <span className="ui-td is-end tr-acts">
                    <Btn size="sm" variant="primary" onClick={() => openIntake(dr.inboundId)}>
                      Open draft
                    </Btn>
                    <Menu
                      align="end"
                      label="Draft actions"
                      items={[
                        {
                          label: "Reject draft",
                          danger: true,
                          icon: <I d="x" />,
                          onSelect: () => {
                            rejectDraft(dr.id);
                            toast("Draft " + ref + " rejected", "No job created");
                          },
                        },
                      ]}
                      trigger={(open, toggle) => (
                        <IconBtn label={"More actions for " + ref} aria-expanded={open} onClick={toggle}>
                          <I d="more" size={16} w={2.6} />
                        </IconBtn>
                      )}
                    />
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <Empty
            icon={<I d="check" size={18} w={2.2} />}
            title="No drafts waiting"
            sub="When an email is processed in Job intake, its draft waits here until someone approves or rejects it."
            action={<Btn size="sm" onClick={() => setUi({ transportTab: "intake" })}>Go to Job intake</Btn>}
          />
        )}
      </Card>

      <SectionHead title="Not read yet" meta={plural(unread.length, "email") + " in the transport mailbox"} />
      <Card pad={false}>
        {unread.length ? (
          <InboundRows list={unread} s={s} action={(ib) => ({ label: "Open in Job intake", primary: false, run: () => openIntake(ib.id) })} />
        ) : (
          <Empty icon={<I d="mail" size={18} />} title="Mailbox read" sub="Every email has been processed." />
        )}
      </Card>
    </>
  );
}

function InboundRows({ list, s, action, reason }: {
  list: Inbound[];
  s: OpsState;
  action: (ib: Inbound) => { label: string; primary: boolean; run: () => void };
  reason?: (ib: Inbound) => string;
}) {
  return (
    <div className="ui-table" style={cols(reason ? "minmax(0,1fr) minmax(0,1.5fr) minmax(0,1.6fr) auto" : "minmax(0,1fr) minmax(0,1.8fr) 84px 168px auto")}>
      <div className="ui-tr is-head">
        <span className="ui-td">Customer</span>
        <span className="ui-td">Email</span>
        {reason ? <span className="ui-td">Why it is held</span> : <><span className="ui-td">Received</span><span className="ui-td">State</span></>}
        <span className="ui-td" />
      </div>
      {list.map((ib, i) => {
        const c = custOf(s, ib.customerId);
        const a = action(ib);
        return (
          <div key={ib.id} className="ui-tr" style={{ ["--i" as string]: i }}>
            <span className="ui-td tr-two">
              <b>{c?.short}</b>
              <small>{ib.from}</small>
            </span>
            <span className="ui-td tr-two">
              <b>{ib.subject}</b>
              <small>
                {ib.id}, {when(ib.receivedAt)}
              </small>
            </span>
            {reason ? (
              <span className="ui-td tr-wrap">{reason(ib)}</span>
            ) : (
              <>
                <span className="ui-td tr-dim">{when(ib.receivedAt)}</span>
                <span className="ui-td">
                  <StatusChip ib={ib} />
                </span>
              </>
            )}
            <span className="ui-td is-end">
              <Btn size="sm" variant={a.primary ? "primary" : "secondary"} onClick={a.run}>
                {a.label}
              </Btn>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ── Exceptions ───────────────────────────────────────────────────────── */

export function Exceptions() {
  const s = useOps();
  const d = derive(s);
  const intake = d.transport.intakeExceptions;
  const jobs = d.transport.jobExceptions;
  const why = (ib: Inbound) => {
    const dr = ib.draftId ? s.drafts.find((x) => x.id === ib.draftId) : undefined;
    if (dr) {
      const b = blockersOf(dr);
      if (b.length) return b.map((x) => x.text).join(" ") + (ib.asked ? " Reply prepared, not sent." : "");
    }
    const notes = ib.extraction?.notes;
    if (ib.scenario === "missing-weight") return "No weight in the email. " + (notes?.weight || "Pulse will not guess it.");
    return inboundStatus(ib).label;
  };
  return (
    <>
      <SectionHead title="Intake" meta={intake.length ? plural(intake.length, "email") + " held before booking" : "Nothing held"} />
      <Card pad={false}>
        {intake.length ? (
          <InboundRows list={intake} s={s} reason={why} action={(ib) => ({ label: "Resolve in Job intake", primary: true, run: () => openIntake(ib.id) })} />
        ) : (
          <Empty icon={<I d="check" size={18} w={2.2} />} title="No intake exceptions" sub="Every email that came in has what a job needs." />
        )}
      </Card>

      <SectionHead title="Tomorrow's jobs" meta={jobs.length ? plural(jobs.length, "job") + " not ready for dispatch" : "All ready"} />
      <Card pad={false}>
        {jobs.length ? (
          <div className="ui-table" style={cols("minmax(0,1fr) minmax(0,1.2fr) minmax(0,1.9fr) 72px auto")}>
            <div className="ui-tr is-head">
              <span className="ui-td">Job</span>
              <span className="ui-td">Delivery</span>
              <span className="ui-td">What is wrong</span>
              <span className="ui-td">Run</span>
              <span className="ui-td" />
            </div>
            {jobs.map((j, i) => (
              <ExceptionRow key={j.id} j={j} s={s} i={i} />
            ))}
          </div>
        ) : (
          <Empty icon={<I d="check" size={18} w={2.2} />} title="Tomorrow's jobs are clear" sub="Every job has its weight and its customer's docket." />
        )}
      </Card>
    </>
  );
}

function ExceptionRow({ j, s, i }: { j: Job; s: OpsState; i: number }) {
  const c = custOf(s, j.customerId);
  const route = j.routeId ? s.routes.find((r) => r.id === j.routeId) : undefined;
  const reasons = [...new Set([
    ...(j.weightKg == null ? ["Weight not confirmed"] : []),
    ...(j.docs.required && !j.docs.original ? ["Customer docket not received"] : []),
    ...j.exceptions,
  ].map((x) => x.trim()))].filter((x, k, arr) => arr.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === k);
  const mail = j.docs.required && !j.docs.original
    ? s.inbound.find((m) => m.kind === "email" && m.matchJobId === j.id && !m.jobId)
    : undefined;
  const act = mail
    ? { label: "Match docket from email", run: () => openIntake(mail.id) }
    : { label: "Open job", run: () => setUi({ jobId: j.id }) };
  return (
    <div className={cls("ui-tr", s.ui.jobId === j.id && "is-selected")} style={{ ["--i" as string]: i }}>
      <span className="ui-td tr-two">
        <button type="button" className="op-link" onClick={() => setUi({ jobId: j.id })}>
          {j.ref}
        </button>
        <small>
          {c?.short}, {j.source === "api" ? "API" : j.source === "portal" ? "portal" : "email"}
        </small>
      </span>
      <span className="ui-td tr-two">
        <b>{j.delivery.name}</b>
        <small>{j.delivery.town}</small>
      </span>
      <span className="ui-td tr-reasons">
        {reasons.map((r) => (
          <span key={r} className={cls("tr-reason", /docket|weight/i.test(r) ? "is-bad" : "is-warn")}>
            <I d="alert" size={12} w={2.2} />
            {r}
          </span>
        ))}
        {mail && <span className="tr-found">Docket found in {mail.id}, waiting to be matched</span>}
      </span>
      <span className="ui-td">
        {route ? (
          <button type="button" className="op-link" onClick={() => openOps("Dispatch", { dispatchRoute: route.id, jobId: null })}>
            {route.code}
          </button>
        ) : (
          <span className="tr-dim">None</span>
        )}
      </span>
      <span className="ui-td is-end">
        <Btn size="sm" variant="primary" onClick={act.run}>
          {act.label}
        </Btn>
      </span>
    </div>
  );
}
