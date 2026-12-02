/* Job intake: three panes. Left, the transport inbox (emails and API batches, newest first).
   Centre, the selected email and a preview of its attachment. Right, what Pulse drafted and
   the one thing to do next (Side.tsx). Panes stack in one column on narrow containers. */

import { useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Card, Chip, Seg } from "../../../../components/ui";
import { useOps, setUi, markRead } from "../../../../ops/store";
import { HERO } from "../../../../ops/seed";
import { fmtDay, fmtStamp, kg } from "../../../../ops/time";
import type { Inbound, OpsState } from "../../../../ops/types";
import { DocketPaper, EmailView, JobStatusChip, SysTag, custOf, when } from "../kit";
import { SidePane, batchJobs } from "./Side";
import { I, StatusChip, cls, inboundStatus, jobFromExtraction, plural } from "./parts";

export function Intake() {
  const s = useOps();
  const [filter, setFilter] = useState<"all" | "open">("all");
  const all = useMemo(() => [...s.inbound].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)), [s.inbound]);
  const openCount = all.filter((i) => inboundStatus(i).open).length;
  const list = filter === "open" ? all.filter((i) => inboundStatus(i).open || i.id === s.ui.inboundId) : all;
  const sel = s.inbound.find((i) => i.id === (s.ui.inboundId || HERO.emailA)) || all[0];

  return (
    <div className="tr-intake">
      <InboundList
        list={list}
        sel={sel}
        filter={filter}
        setFilter={setFilter}
        allCount={all.length}
        openCount={openCount}
      />
      {sel ? (
        <>
          {sel.kind === "api" ? <ApiPane key={sel.id} ib={sel} s={s} /> : <MailPane key={sel.id} ib={sel} />}
          <div className="tr-side">
            <SidePane key={sel.id} ib={sel} />
          </div>
        </>
      ) : null}
    </div>
  );
}

/* ── left: the inbox ──────────────────────────────────────────────────── */

function InboundList({ list, sel, filter, setFilter, allCount, openCount }: {
  list: Inbound[];
  sel?: Inbound;
  filter: "all" | "open";
  setFilter: (f: "all" | "open") => void;
  allCount: number;
  openCount: number;
}) {
  const s = useOps();
  const box = useRef<HTMLDivElement>(null);
  const pick = (ib: Inbound) => {
    setUi({ inboundId: ib.id });
    if (!ib.read) markRead(ib.id);
  };
  // Up and down move through the inbox, like a mail client.
  const keys = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const at = Math.max(0, list.findIndex((i) => i.id === sel?.id));
    const next = list[Math.min(list.length - 1, Math.max(0, at + (e.key === "ArrowDown" ? 1 : -1)))];
    if (!next) return;
    pick(next);
    box.current?.querySelector<HTMLButtonElement>('[data-ib="' + next.id + '"]')?.focus();
  };
  return (
    <Card
      pad={false}
      className="tr-list"
      title="Inbound"
      actions={
        <Seg
          size="sm"
          label="Show"
          value={filter}
          onPick={(id) => setFilter(id as "all" | "open")}
          items={[
            { id: "all", label: "All", count: allCount },
            { id: "open", label: "Open", count: openCount },
          ]}
        />
      }
    >
      <div className="tr-list-scroll" ref={box} onKeyDown={keys} role="listbox" aria-label="Inbound emails and API batches">
        {list.map((ib, i) => {
          const c = custOf(s, ib.customerId);
          const on = ib.id === sel?.id;
          return (
            <button
              key={ib.id}
              type="button"
              role="option"
              aria-selected={on}
              data-ib={ib.id}
              className={cls("tr-ib", on && "is-on", !ib.read && "is-unread")}
              style={{ ["--i" as string]: Math.min(i, 12) }}
              onClick={() => pick(ib)}
            >
              <span className="tr-ib-ic" aria-hidden="true">
                <I d={ib.kind === "api" ? "api" : "mail"} size={15} />
              </span>
              <span className="tr-ib-main">
                <span className="tr-ib-top">
                  <span className="tr-ib-name">{c?.short || ib.from}</span>
                  {!ib.read && <span className="tr-ib-dot" aria-label="Unread" />}
                  <time>{when(ib.receivedAt)}</time>
                </span>
                <span className="tr-ib-subj">{ib.subject}</span>
                <span className="tr-ib-meta">
                  <StatusChip ib={ib} />
                  {ib.kind === "api" ? (
                    <span className="tr-ib-att">API batch</span>
                  ) : ib.attachments.length > 0 ? (
                    <span className="tr-ib-att" title={ib.attachments.map((a) => a.name).join(", ")}>
                      <I d="clip" size={12} />
                      {ib.attachments.length}
                    </span>
                  ) : null}
                </span>
              </span>
            </button>
          );
        })}
        {!list.length && <p className="tr-list-empty">Nothing open. Every email has been read and settled.</p>}
      </div>
    </Card>
  );
}

/* ── centre: the email and its attachment ─────────────────────────────── */

function MailPane({ ib }: { ib: Inbound }) {
  const s = useOps();
  const c = custOf(s, ib.customerId);
  const [att, setAtt] = useState<string | null>(ib.attachments[0]?.id ?? null);
  const a = ib.attachments.find((x) => x.id === att);
  const linked = ib.jobId ? s.jobs.find((j) => j.id === ib.jobId) : undefined;
  const docJob = a?.kind === "docket" ? jobFromExtraction(ib, c) || linked || null : null;
  return (
    <Card className="tr-mail">
      <EmailView inbound={ib} customer={c} activeAttachment={att} onOpenAttachment={(id) => setAtt(att === id ? null : id)} />
      {a && (
        <div className="tr-att">
          <div className="tr-att-head">
            <I d="doc" />
            <b>{a.name}</b>
            <span>
              Page 1 of {a.pages}
            </span>
            <span className="ui-spacer" />
            <Chip tone="neutral">Demo document</Chip>
          </div>
          {docJob ? (
            <div className="tr-att-desk">
              <DocketPaper job={docJob} customer={c} copy="original" compact />
            </div>
          ) : (
            <p className="tr-foot">No preview for this file.</p>
          )}
          <p className="tr-foot">Preview drawn from what Pulse read off the attachment. Fictional document for the demo.</p>
        </div>
      )}
      {!ib.attachments.length && <p className="tr-foot tr-noatt">No attachments. Everything Pulse knows came from the email body and the account.</p>}
    </Card>
  );
}

/* ── centre: an API batch ─────────────────────────────────────────────── */

function ApiPane({ ib, s }: { ib: Inbound; s: OpsState }) {
  const c = custOf(s, ib.customerId);
  const jobs = batchJobs(ib, s);
  return (
    <Card className="tr-mail" pad={false}>
      <div className="tr-api-head">
        <article className="op-mail">
          <header>
            <h2>{ib.subject}</h2>
            <div className="op-mail-from">
              <b>{ib.from}</b>
              <SysTag sys="api" />
              <time>{fmtStamp(ib.receivedAt)}</time>
            </div>
            <div className="op-mail-to">{ib.api?.endpoint}, {c?.name}</div>
          </header>
          <div className="op-mail-body">
            {ib.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </article>
      </div>
      <div className="tr-api-sub">
        <b>Jobs created</b>
        <span>{plural(jobs.length, "job")}, each matched to its Eureka number</span>
      </div>
      <div className="ui-table tr-api-table" style={{ ["--cols" as string]: "minmax(0,1.1fr) minmax(0,1.5fr) 92px 96px 116px" }}>
        <div className="ui-tr is-head">
          <span className="ui-td">Reference</span>
          <span className="ui-td">Delivery</span>
          <span className="ui-td is-num">Load</span>
          <span className="ui-td">Docket</span>
          <span className="ui-td">Status</span>
        </div>
        {jobs.map((j, i) => (
          <div
            key={j.id}
            className={cls("ui-tr is-click", s.ui.jobId === j.id && "is-selected")}
            style={{ ["--i" as string]: Math.min(i, 12) }}
            role="button"
            tabIndex={0}
            onClick={() => setUi({ jobId: j.id })}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setUi({ jobId: j.id }))}
          >
            <span className="ui-td tr-two">
              <b>{j.ref}</b>
              <small>{j.eurekaId}</small>
            </span>
            <span className="ui-td tr-two">
              <b>{j.delivery.name}</b>
              <small>
                {j.delivery.town}, {fmtDay(j.date)}
              </small>
            </span>
            <span className="ui-td is-num tr-two is-r">
              <b>{plural(j.pallets, "pallet")}</b>
              <small>{j.weightKg == null ? "No weight" : kg(j.weightKg)}</small>
            </span>
            <span className="ui-td">
              {!j.docs.required ? (
                <span className="tr-dim">Electronic</span>
              ) : j.docs.original ? (
                <Chip tone="ok">Received</Chip>
              ) : (
                <Chip tone="warn">Awaited</Chip>
              )}
            </span>
            <span className="ui-td">
              <JobStatusChip status={j.status} />
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
