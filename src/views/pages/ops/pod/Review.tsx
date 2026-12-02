/* Received and Exceptions: the scan next to what Pulse read, matched against the job. A person
   attaches it, flags it, or settles an exception. Received keeps the PODs attached here this
   session so the customer response can be prepared straight after. */

import { useState, type CSSProperties } from "react";
import { Btn, Card, Chip, Empty, Menu, type MenuItem } from "../../../../components/ui";
import { useOps, attachPod, flagPod, logEvent, scanPod, setUi } from "../../../../ops/store";
import { derive } from "../../../../ops/derive";
import { OWNER_NAME } from "../../../../ops/seed";
import { fmtStamp, fmtTime, isoNow } from "../../../../ops/time";
import { SimNote, toast } from "../kit";
import { usePersist } from "../../../../components/usePersist";
import {
  Compare, DonePanel, ScanPreview, addOutcome, cls, compareRows, conditionNoted, driverFor, noPrintedName, noteOf, oldestFirst, rowOf, rowsOf,
  selectReceived, useExcSel, useOutcomes, useRecSel, type Outcome, type PodRow,
} from "./parts";

const MoreIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="5" cy="12" r="1.7" />
    <circle cx="12" cy="12" r="1.7" />
    <circle cx="19" cy="12" r="1.7" />
  </svg>
);

function MoreMenu({ label, items }: { label: string; items: MenuItem[] }) {
  return (
    <Menu
      label={label}
      align="end"
      items={items}
      trigger={(open, toggle) => (
        <button type="button" className="ui-icon-btn pd-more-btn" aria-label={label} aria-expanded={open} onClick={toggle}>
          <MoreIcon />
        </button>
      )}
    />
  );
}

/* ── the strip of items along the top ─────────────────────────────────── */

type StripItem = { row: PodRow; sub: string; state: "open" | "check" | "bad" | "done"; doneLabel?: string };

function Strip({ items, sel, onSel, label }: { items: StripItem[]; sel: string | undefined; onSel: (id: string) => void; label: string }) {
  return (
    <div className="pd-strip" role="listbox" aria-label={label}>
      {items.map((it, i) => (
        <button
          key={it.row.pod.id}
          type="button"
          role="option"
          aria-selected={sel === it.row.pod.id}
          className={cls("pd-strip-item", "is-" + it.state)}
          style={{ "--i": i } as CSSProperties}
          onClick={() => onSel(it.row.pod.id)}
        >
          <i aria-hidden="true" />
          <span>
            <b>{it.row.job.ref}</b>
            <small>{it.row.c?.short}</small>
          </span>
          <small className="pd-strip-sub">{it.state === "done" ? it.doneLabel || "Attached" : it.sub}</small>
        </button>
      ))}
    </div>
  );
}

function ReviewHead({ row }: { row: PodRow }) {
  return (
    <span className="pd-rv-title">
      {row.job.ref}
      <span>{row.c?.name}</span>
    </span>
  );
}

/* ── Received ─────────────────────────────────────────────────────────── */

export function ReceivedView() {
  const s = useOps();
  const d = derive(s);
  const [sel, setSel] = useRecSel();
  const [done, setDone] = usePersist<string[]>("pod.recDone", []);
  const open = rowsOf(s, d.pod.received).sort((a, b) => (a.pod.scannedAt || "").localeCompare(b.pod.scannedAt || ""));
  const finished = done
    .map((id) => s.pods.find((p) => p.id === id))
    .filter((p) => p && p.stage === "attached")
    .map((p) => rowOf(s, p)!)
    .filter(Boolean);
  const all = [...open, ...finished];
  const cur = all.find((r) => r.pod.id === sel) || open[0] || finished[0];

  if (!cur) {
    return (
      <Card>
        <Empty
          title="Nothing waiting for a check"
          sub="Signed dockets land here once they are scanned and Pulse has read them. Upload a scan from Awaiting."
          action={<Btn size="sm" onClick={() => setUi({ podTab: "awaiting" })}>Open Awaiting</Btn>}
        />
      </Card>
    );
  }

  const items: StripItem[] = [
    ...open.map((r) => ({
      row: r,
      sub: r.pod.scannedAt ? "Scanned " + fmtTime(r.pod.scannedAt) : "Scanned",
      state: (compareRows(r).some((x) => x.mark !== "ok") || r.pod.read?.conf === "check" ? "check" : "open") as StripItem["state"],
    })),
    ...finished.map((r) => ({ row: r, sub: "", state: "done" as const, doneLabel: r.pod.reply ? "Response prepared" : "Attached" })),
  ];

  const next = (after: string) => open.find((r) => r.pod.id !== after)?.pod.id;

  return (
    <div className="pd-stack">
      <div className="pd-strip-row">
        <span className="pd-strip-label">
          {open.length ? open.length + " to check" : "All checked"}
          {finished.length ? ", " + finished.length + " attached" : ""}
        </span>
        <Strip items={items} sel={cur.pod.id} onSel={setSel} label="Scanned dockets" />
      </div>
      <Card className="pd-rv-card" title={<ReviewHead row={cur} />} meta={cur.pod.id + ", matched to " + cur.job.id + (cur.job.eurekaId ? ", Eureka " + cur.job.eurekaId : "")}
        actions={cur.pod.stage === "attached" ? <Chip tone="ok" dot>Attached</Chip> : <Chip tone="info" dot>Received for review</Chip>}>
        <ReceivedBody
          key={cur.pod.id}
          row={cur}
          onAttached={() => {
            setSel(cur.pod.id);
            setDone((prev) => (prev.includes(cur.pod.id) ? prev : prev.concat(cur.pod.id)));
          }}
          onFlagged={() => {
            const n = next(cur.pod.id);
            setSel(n || null);
          }}
        />
      </Card>
    </div>
  );
}

const REASONS = [
  "Pallet count on the docket does not match the job",
  "Signed, but no printed name",
  "Damage or shortage noted on the docket",
  "Wrong docket for this job",
  "Scan unreadable, needs a rescan",
  "Other",
];

function ReceivedBody({ row, onAttached, onFlagged }: { row: PodRow; onAttached: () => void; onFlagged: () => void }) {
  const [flagging, setFlagging] = useState(false);
  const { pod, job } = row;

  const attach = () => {
    attachPod(pod.id);
    onAttached();
    toast("Signed POD attached to " + job.id, "Prepare the customer response next, or move on to the next scan.");
  };

  return (
    <div className="pd-rv">
      <ScanPreview row={row} />
      <div className="pd-rv-side">
        {pod.stage === "attached" ? (
          <>
            <Compare row={row} />
            <DonePanel row={row} />
          </>
        ) : (
          <>
            <Compare row={row} />
            {flagging ? (
              <FlagForm row={row} onCancel={() => setFlagging(false)} onDone={onFlagged} />
            ) : (
              <div className="pd-actions">
                <Btn variant="primary" onClick={attach}>Attach to job</Btn>
                <Btn onClick={() => setFlagging(true)}>Flag exception</Btn>
                <MoreMenu label={"More for " + job.ref} items={[{ label: "Open job", onSelect: () => setUi({ jobId: job.id }) }]} />
              </div>
            )}
            <SimNote>Attaching puts the scan on the job in Pulse and on the Eureka record. Eureka is simulated in this demo.</SimNote>
          </>
        )}
      </div>
    </div>
  );
}

function FlagForm({ row, onCancel, onDone }: { row: PodRow; onCancel: () => void; onDone: () => void }) {
  const { pod, job } = row;
  const r = pod.read;
  const guess =
    r && r.pallets !== job.pallets ? REASONS[0] : noPrintedName(pod) ? REASONS[1] : r && conditionNoted(r.condition) ? REASONS[2] : "";
  const [pick, setPick] = useState(guess);
  const [detail, setDetail] = useState(r && pick === REASONS[2] && conditionNoted(r.condition) ? r.condition : "");
  const reason = !pick ? "" : pick === "Other" ? detail.trim() : pick + (detail.trim() ? ": " + detail.trim() : "");
  const submit = () => {
    if (!reason) return;
    flagPod(pod.id, reason);
    toast("POD for " + job.ref + " flagged", "It is in Exceptions with the reason.");
    onDone();
  };
  return (
    <form
      className="pd-form"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <fieldset>
        <legend>Why is this an exception?</legend>
        <div className="pd-radios">
          {REASONS.map((x) => (
            <label key={x} className={cls("pd-radio", pick === x && "is-on")}>
              <input type="radio" name={"reason-" + pod.id} value={x} checked={pick === x} onChange={() => setPick(x)} />
              <span>{x}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="pd-label">
        <span>{pick === "Other" ? "Reason" : "Detail (optional)"}</span>
        <input className="pd-input" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder={pick === "Other" ? "Say what is wrong" : "Anything the office should know"} />
      </label>
      <div className="pd-actions">
        <Btn type="submit" variant="danger" disabled={!reason}>Flag exception</Btn>
        <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
      </div>
    </form>
  );
}

/* ── Exceptions ───────────────────────────────────────────────────────── */

type Kind = "noname" | "short" | "other";
const kindOf = (row: PodRow): Kind => {
  const e = row.pod.exception || "";
  if (/printed name/i.test(e) || noPrintedName(row.pod)) return "noname";
  if (/pallet|short/i.test(e)) return "short";
  return "other";
};

export function ExceptionsView() {
  const s = useOps();
  const d = derive(s);
  const [sel, setSel] = useExcSel();
  const [done, setDone] = usePersist<string[]>("pod.excDone", []);
  const [outcomes] = useOutcomes();
  const open = rowsOf(s, d.pod.exceptions).sort(oldestFirst);
  const finished = done
    .map((id) => s.pods.find((p) => p.id === id))
    .filter((p) => p && p.stage === "attached")
    .map((p) => rowOf(s, p)!)
    .filter(Boolean);
  const all = [...open, ...finished];
  const cur = all.find((r) => r.pod.id === sel) || open[0] || finished[0];

  if (!cur) {
    return (
      <Card>
        <Empty
          title="No POD exceptions"
          sub="A POD lands here when a scan does not match its job: a missing printed name, a short count, damage noted."
          action={<Btn size="sm" onClick={() => setUi({ podTab: "received" })}>Open Received</Btn>}
        />
      </Card>
    );
  }

  const items: StripItem[] = [
    ...open.map((r) => ({ row: r, sub: kindOf(r) === "noname" ? "No printed name" : kindOf(r) === "short" ? "Pallet count short" : "Flagged", state: "bad" as const })),
    ...finished.map((r) => ({ row: r, sub: "", state: "done" as const, doneLabel: r.pod.reply ? "Response prepared" : "Accepted" })),
  ];

  return (
    <div className="pd-stack">
      <div className="pd-strip-row">
        <span className="pd-strip-label">
          {open.length ? open.length + " to settle" : "All settled"}
          {finished.length ? ", " + finished.length + " accepted" : ""}
        </span>
        <Strip items={items} sel={cur.pod.id} onSel={setSel} label="POD exceptions" />
      </div>
      <Card className="pd-rv-card" title={<ReviewHead row={cur} />} meta={cur.pod.id + ", job " + cur.job.id + (cur.job.eurekaId ? ", Eureka " + cur.job.eurekaId : "")}
        actions={cur.pod.stage === "attached" ? <Chip tone="ok" dot>Accepted</Chip> : <Chip tone="bad" dot>Exception</Chip>}>
        <ExceptionBody
          key={cur.pod.id}
          row={cur}
          outs={outcomes[cur.pod.id] || []}
          onAccepted={() => {
            setSel(cur.pod.id);
            setDone((prev) => (prev.includes(cur.pod.id) ? prev : prev.concat(cur.pod.id)));
          }}
          onGone={() => setSel(open.find((r) => r.pod.id !== cur.pod.id)?.pod.id || null)}
        />
      </Card>
    </div>
  );
}

function ExceptionBody({ row, outs, onAccepted, onGone }: { row: PodRow; outs: Outcome[]; onAccepted: () => void; onGone: () => void }) {
  const s = useOps();
  const { pod, job, c } = row;
  const kind = kindOf(row);
  const [noting, setNoting] = useState(false);
  const drv = driverFor(s, job);
  const rescanAsked = outs.some((o) => o.kind === "rescan");
  const csFlagged = outs.some((o) => o.kind === "cs");
  const ref = { page: "POD" as const, id: pod.id, label: job.ref };

  if (pod.stage === "attached") {
    return (
      <div className="pd-rv">
        <ScanPreview row={row} />
        <div className="pd-rv-side">
          <Outcomes outs={outs} />
          <DonePanel row={row} note={noteOf(outs)} />
        </div>
      </div>
    );
  }

  const requestRescan = () => {
    const who = drv?.name || "the driver";
    addOutcome(pod.id, { kind: "rescan", at: isoNow(), text: "Rescan requested from " + who + ". Simulated, nothing was sent." });
    logEvent({ sys: "pulse", actor: OWNER_NAME, kind: "person", division: "transport", simulated: true, ref,
      text: "Rescan of the signed docket for " + job.ref + " requested from " + who + ". Simulated, not sent" });
    toast("Rescan requested from " + who, "Simulated. Upload the new scan here when it comes in.");
  };
  const uploadRescan = () => {
    scanPod(pod.id, "Rescan_" + job.ref + ".pdf");
    selectReceived(pod.id);
    toast("Rescan read for " + job.ref, "It is back in Received for a check.");
    onGone();
  };
  const flagCs = () => {
    addOutcome(pod.id, { kind: "cs", at: isoNow(), text: "Flagged to customer service to agree the shortage with " + (c?.short || "the customer") + "." });
    logEvent({ sys: "pulse", actor: OWNER_NAME, kind: "person", division: "transport", ref,
      text: "POD for " + job.ref + " flagged to customer service: " + (pod.exception || "needs a look") });
    toast("Flagged to customer service", job.ref + ": " + (pod.exception || "needs a look"));
  };
  const accept = (note: string) => {
    attachPod(pod.id);
    addOutcome(pod.id, { kind: "note", at: isoNow(), text: note });
    logEvent({ sys: "pulse", actor: OWNER_NAME, kind: "person", division: "transport", ref, text: "POD for " + job.ref + " accepted with a note: " + note });
    onAccepted();
    toast("POD accepted with a note", job.ref + " is on the job and in the Completed archive.");
  };

  type Act = { label: string; run: () => void };
  const acts: Record<string, Act> = {
    rescan: { label: "Request a rescan", run: requestRescan },
    upload: { label: "Upload rescan", run: uploadRescan },
    cs: { label: "Flag to customer service", run: flagCs },
    note: { label: "Accept with note", run: () => setNoting(true) },
  };
  const primary: Act =
    kind === "short" ? (csFlagged ? acts.note : acts.cs) : rescanAsked ? acts.upload : acts.rescan;
  const rest = (["rescan", "upload", "cs", "note"] as const)
    .filter((k) => acts[k] !== primary)
    .filter((k) => (k === "upload" ? rescanAsked : k === "rescan" ? !rescanAsked : k === "cs" ? !csFlagged : true))
    .map((k) => ({ label: acts[k].label, onSelect: acts[k].run }));

  const defNote =
    kind === "short" && pod.read
      ? "Consignee signed for " + pod.read.pallets + " of " + job.pallets + " pallets. " + (csFlagged ? "Customer service is agreeing it with " + (c?.short || "the customer") + "." : "")
      : kind === "noname"
        ? "Signed without a printed name. " + (drv ? drv.name + " confirms who signed." : "Driver confirms who signed.")
        : "Accepted after review.";

  return (
    <div className="pd-rv">
      <ScanPreview row={row} />
      <div className="pd-rv-side">
        <div className="pd-reason">
          <b>Why it is here</b>
          <p>{pod.exception || "Flagged after review."}</p>
          {pod.scannedAt && <small>Scanned {fmtStamp(pod.scannedAt)}{pod.scannedBy ? " by " + pod.scannedBy : ""}</small>}
        </div>
        <Compare row={row} />
        <Outcomes outs={outs} />
        {noting ? (
          <NoteForm initial={defNote.trim()} onCancel={() => setNoting(false)} onSave={accept} />
        ) : (
          <div className="pd-actions">
            <Btn variant="primary" onClick={primary.run}>{primary.label}</Btn>
            <MoreMenu label={"More for " + job.ref} items={[...rest, "divider", { label: "Open job", onSelect: () => setUi({ jobId: job.id }) }]} />
          </div>
        )}
        <SimNote>
          {kind === "short"
            ? "A short delivery is agreed with the customer before the POD goes on the job. Accepting keeps your note with it."
            : "The customer needs a printed name for audit. A rescan of the signed copy with the name added clears it."}
        </SimNote>
      </div>
    </div>
  );
}

function Outcomes({ outs }: { outs: Outcome[] }) {
  if (!outs.length) return null;
  return (
    <ol className="pd-outs" aria-label="What has been done">
      {outs.map((o, i) => (
        <li key={i}>
          <time>{fmtStamp(o.at)}</time>
          <span>{o.kind === "note" ? "Accepted with a note: " + o.text : o.text}</span>
        </li>
      ))}
    </ol>
  );
}

function NoteForm({ initial, onCancel, onSave }: { initial: string; onCancel: () => void; onSave: (note: string) => void }) {
  const [note, setNote] = useState(initial);
  return (
    <form
      className="pd-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (note.trim()) onSave(note.trim());
      }}
    >
      <label className="pd-label">
        <span>Note to keep with the POD</span>
        <textarea className="pd-input is-area" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <div className="pd-actions">
        <Btn type="submit" variant="primary" disabled={!note.trim()}>Accept and attach</Btn>
        <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
      </div>
    </form>
  );
}
