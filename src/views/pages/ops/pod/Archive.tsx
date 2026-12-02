/* The Completed archive, search results across every stage, and the drawer that shows one
   completed POD: the signed preview, who signed and when, the references, a demo download and
   a prepared (never sent) email to the customer. */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Btn, Card, Chip, Drawer, Empty, Seg } from "../../../../components/ui";
import { usePersist } from "../../../../components/usePersist";
import { useOps, setUi } from "../../../../ops/store";
import { derive } from "../../../../ops/derive";
import { fmtDay, fmtTime, fmtWeekday, num, ymdOf } from "../../../../ops/time";
import {
  STAGE, PodFacts, ReplyDraft, ScanPreview, cls, downloadPod, newestFirst, noPrintedName, noteOf, prepareReply, rowOf, rowsOf, searchPods,
  useOutcomes, type PodRow,
} from "./parts";

/* ── table ────────────────────────────────────────────────────────────── */

function PodTable({ rows, onOpen, stage }: { rows: PodRow[]; onOpen: (id: string) => void; stage?: boolean }) {
  return (
    <div className={cls("ui-table pd-tbl", stage && "is-stage")} role="table" aria-label="Proofs of delivery">
      <div className="ui-tr is-head" role="row">
        <span className="ui-td" role="columnheader">Reference</span>
        <span className="ui-td pd-c-when" role="columnheader">Delivered</span>
        <span className="ui-td pd-c-dest" role="columnheader">Destination</span>
        <span className="ui-td pd-c-who" role="columnheader">Recipient</span>
        <span className="ui-td pd-c-job" role="columnheader">Job</span>
        <span className="ui-td pd-c-chip" role="columnheader">{stage ? "Stage" : "POD"}</span>
      </div>
      {rows.map((r, i) => {
        const who = r.pod.read ? (noPrintedName(r.pod) ? "No printed name" : r.pod.read.recipient) : r.job.recipient || "Not read yet";
        return (
          <button
            key={r.pod.id}
            type="button"
            role="row"
            className="ui-tr is-click pd-tbl-row"
            style={{ "--i": Math.min(i, 14) } as CSSProperties}
            onClick={() => onOpen(r.pod.id)}
            aria-label={"Open POD for " + r.job.ref}
          >
            <span className="ui-td pd-two" role="cell">
              <b>{r.job.ref}</b>
              <small>{r.c?.short}</small>
            </span>
            <span className="ui-td pd-two pd-c-when" role="cell">
              <b>{fmtDay(r.job.date)}</b>
              <small>{r.job.deliveredAt ? fmtTime(r.job.deliveredAt) : ""}</small>
            </span>
            <span className="ui-td pd-two pd-c-dest" role="cell">
              <b>{r.job.delivery.name}</b>
              <small>{r.job.delivery.town}</small>
            </span>
            <span className="ui-td pd-c-who" role="cell">{who}</span>
            <span className="ui-td pd-two pd-c-job" role="cell">
              <b className="pd-num">{r.job.id}</b>
              <small className="pd-num">{r.job.eurekaId ? "Eureka " + r.job.eurekaId : "Not in Eureka"}</small>
            </span>
            <span className="ui-td pd-c-chip" role="cell">
              {stage ? (
                <Chip tone={STAGE[r.pod.stage][0]} dot>{STAGE[r.pod.stage][1]}</Chip>
              ) : (
                <Chip tone={r.pod.kind === "paper" ? "neutral" : "info"}>{r.pod.kind === "paper" ? "Paper scan" : "Electronic"}</Chip>
              )}
              {r.pod.reply && <span className="pd-replied" title="Customer response prepared (simulated)">Reply ready</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ── archive ──────────────────────────────────────────────────────────── */

const PAGE = 40;

export function ArchiveView({ onOpen }: { onOpen: (id: string) => void }) {
  const s = useOps();
  const d = derive(s);
  const [kind, setKind] = usePersist<"all" | "paper" | "electronic">("pod.archKind", "all");
  const [limit, setLimit] = useState(PAGE);
  const all = rowsOf(s, d.pod.archive).sort(newestFirst);
  const paper = all.filter((r) => r.pod.kind === "paper").length;
  const rows = kind === "all" ? all : all.filter((r) => r.pod.kind === kind);
  const shown = rows.slice(0, limit);
  return (
    <Card
      pad={false}
      title="Completed archive"
      meta={num(all.length) + " signed PODs on their jobs, newest first. Search above by reference, date, destination, job, Eureka number or recipient."}
      actions={
        <Seg size="sm" label="Kind of POD" value={kind} onPick={(v) => { setKind(v as typeof kind); setLimit(PAGE); }}
          items={[
            { id: "all", label: "All", count: num(all.length) },
            { id: "paper", label: "Paper", count: num(paper) },
            { id: "electronic", label: "Electronic", count: num(all.length - paper) },
          ]} />
      }
    >
      {shown.length ? <PodTable rows={shown} onOpen={onOpen} /> : <Empty title="No completed PODs yet" sub="Attached PODs collect here." />}
      {rows.length > shown.length && (
        <div className="pd-more">
          <span>Showing {num(shown.length)} of {num(rows.length)}</span>
          <Btn size="sm" onClick={() => setLimit((l) => l + PAGE)}>Show {Math.min(PAGE, rows.length - shown.length)} more</Btn>
        </div>
      )}
    </Card>
  );
}

/* ── search results, whatever the stage ───────────────────────────────── */

export function SearchResults({ q, onOpen }: { q: string; onOpen: (id: string) => void }) {
  const s = useOps();
  const rows = searchPods(s, q);
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [q]);
  const shown = rows.slice(0, limit);
  const clear = () => setUi({ podQuery: "" });
  return (
    <Card
      pad={false}
      title={rows.length ? num(rows.length) + (rows.length === 1 ? " POD matches " : " PODs match ") + "“" + q.trim() + "”" : "No POD matches “" + q.trim() + "”"}
      meta="Across every stage: awaiting, received, exceptions and the archive."
      actions={<Btn size="sm" variant="ghost" onClick={clear}>Clear search</Btn>}
    >
      {rows.length ? (
        <PodTable rows={shown} onOpen={onOpen} stage />
      ) : (
        <Empty
          title="Nothing found"
          sub="Try a customer reference like LP-60318, a town, a job or Eureka number, a recipient, or a date such as 2 September."
          action={<Btn size="sm" onClick={clear}>Clear search</Btn>}
        />
      )}
      {rows.length > shown.length && (
        <div className="pd-more">
          <span>Showing {num(shown.length)} of {num(rows.length)}</span>
          <Btn size="sm" onClick={() => setLimit((l) => l + PAGE)}>Show more</Btn>
        </div>
      )}
    </Card>
  );
}

/* ── the drawer for one completed POD ─────────────────────────────────── */

export function PodDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useOps();
  const [outcomes] = useOutcomes();
  const row = rowOf(s, s.pods.find((p) => p.id === id));
  const mail = useRef<HTMLDivElement>(null);
  const hadReply = useRef(!!row?.pod.reply);
  useEffect(() => {
    if (row?.pod.reply && !hadReply.current) {
      hadReply.current = true;
      window.setTimeout(() => mail.current?.scrollIntoView({ block: "start", behavior: "smooth" }), 60);
    }
  }, [row?.pod.reply]);
  if (!row) return null;
  const { pod, job, c } = row;
  const r = pod.read;
  const note = noteOf(outcomes[pod.id]);
  const signedAt = r?.signedAt || job.deliveredAt;
  const recipient = r ? (noPrintedName(pod) ? "Signed, no printed name" : r.recipient) : job.recipient || "Not recorded";
  return (
    <Drawer
      open
      onClose={onClose}
      width={660}
      title={job.ref + " · " + (c?.short || "")}
      sub={pod.id + ", " + (pod.kind === "paper" ? "signed paper docket" : "electronic POD") + ", job " + job.id + (job.eurekaId ? ", Eureka " + job.eurekaId : "")}
      actions={<Btn size="sm" onClick={() => downloadPod(row, note)}>Download</Btn>}
    >
      <div className="pd-dr">
        <div className="pd-dr-key">
          <div>
            <small>Signed for by</small>
            <b>{recipient}</b>
          </div>
          <div>
            <small>Delivered</small>
            <b>{signedAt ? fmtWeekday(ymdOf(signedAt)) + " " + ymdOf(signedAt).slice(0, 4) : fmtDay(job.date)}</b>
            <span>{signedAt ? "at " + fmtTime(signedAt) : ""}</span>
          </div>
          <div>
            <small>Delivery reference</small>
            <b>{job.ref}</b>
            <span>{job.delivery.name}, {job.delivery.town}</span>
          </div>
        </div>
        <div className="pd-dr-chips">
          <Chip tone={STAGE[pod.stage][0]} dot>{STAGE[pod.stage][1]}</Chip>
          <Chip tone={pod.kind === "paper" ? "neutral" : "info"}>{pod.kind === "paper" ? "Paper docket, scanned" : "Electronic, from Eureka"}</Chip>
          {job.invoiced && <Chip tone="ok">Invoiced, {job.invoiced.batch}</Chip>}
          {pod.reply && <Chip tone="warn" dot>Reply prepared, not sent</Chip>}
        </div>
        <ScanPreview row={row} />
        <div className={cls("pd-actions", "pd-dr-acts")}>
          {pod.stage === "attached" &&
            (pod.reply ? (
              <Btn variant="primary" onClick={() => mail.current?.scrollIntoView({ block: "start", behavior: "smooth" })}>See prepared email</Btn>
            ) : (
              <Btn variant="primary" onClick={() => prepareReply(row)}>Prepare email to customer</Btn>
            ))}
          <Btn onClick={() => downloadPod(row, note)}>Download</Btn>
          <Btn variant="ghost" onClick={() => { onClose(); setUi({ jobId: job.id }); }}>Open job</Btn>
        </div>
        <div ref={mail} className="pd-dr-mail">
          <ReplyDraft row={row} />
        </div>
        <PodFacts row={row} note={note} />
      </div>
    </Drawer>
  );
}
