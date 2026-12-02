/* Shared parts for the Proof of delivery page: row lookups, POD search, the scan preview,
   the read-versus-job comparison, the prepared customer reply, the demo download and the
   small session state the store does not hold (picked images, exception outcomes, notes).
   Styles in src/styles/ops-pod.css (prefix pd-). Nothing here is live. */

import { useRef, useState, type ChangeEvent, type CSSProperties, type ReactNode } from "react";
import { Btn, Chip, Seg, type Tone } from "../../../../components/ui";
import { usePersist, setPersist } from "../../../../components/usePersist";
import { DocketPaper, SimNote, Facts, custOf, placeLines, toast } from "../kit";
import { preparePodReply, scanPod } from "../../../../ops/store";
import { searchJobs } from "../../../../ops/derive";
import { OWNER_NAME } from "../../../../ops/seed";
import { fmtDay, fmtLong, fmtStamp, fmtTime, fmtWeekday, ymdOf } from "../../../../ops/time";
import type { Customer, Job, OpsState, OpsUi, Pod, PodStage } from "../../../../ops/types";

export const cls = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/* ── rows ─────────────────────────────────────────────────────────────── */

export interface PodRow {
  pod: Pod;
  job: Job;
  c?: Customer;
}

const jobMaps = new WeakMap<OpsState, Map<string, Job>>();
function jobMap(s: OpsState): Map<string, Job> {
  let m = jobMaps.get(s);
  if (!m) {
    m = new Map(s.jobs.map((j) => [j.id, j]));
    jobMaps.set(s, m);
  }
  return m;
}

export function rowOf(s: OpsState, pod: Pod | undefined): PodRow | null {
  if (!pod) return null;
  const job = jobMap(s).get(pod.jobId);
  return job ? { pod, job, c: custOf(s, job.customerId) } : null;
}

export function rowsOf(s: OpsState, pods: Pod[]): PodRow[] {
  const out: PodRow[] = [];
  for (const p of pods) {
    const r = rowOf(s, p);
    if (r) out.push(r);
  }
  return out;
}

const deliveredKey = (r: PodRow) => r.job.deliveredAt || r.job.date;
export const oldestFirst = (a: PodRow, b: PodRow) => deliveredKey(a).localeCompare(deliveredKey(b));
export const newestFirst = (a: PodRow, b: PodRow) => deliveredKey(b).localeCompare(deliveredKey(a));

export const tabFor = (stage: PodStage): OpsUi["podTab"] =>
  stage === "awaiting" ? "awaiting" : stage === "scanned" ? "received" : stage === "exception" ? "exceptions" : "archive";

export const STAGE: Record<PodStage, [Tone, string]> = {
  awaiting: ["warn", "Awaiting return"],
  scanned: ["info", "Received for review"],
  exception: ["bad", "Exception"],
  attached: ["ok", "Completed"],
};

export function driverFor(s: OpsState, job: Job): { name: string; code: string } | null {
  const r = job.routeId ? s.routes.find((x) => x.id === job.routeId) : undefined;
  const d = r?.driverId ? s.drivers.find((x) => x.id === r.driverId) : undefined;
  return d && r ? { name: d.name, code: r.code } : null;
}

/* ── search: by customer ref, date, destination, job, Eureka number or recipient ── */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function searchPods(s: OpsState, q: string): PodRow[] {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  const words = t.split(/\s+/);
  const byJob = new Map(s.pods.map((p) => [p.jobId, p]));
  const jobs = s.jobs.filter((j) => byJob.has(j.id));
  // The shared search first (ref, job, Eureka, destination, recipient, yyyy-mm-dd) ...
  const hit = new Set(searchJobs(s, q, jobs).map((j) => j.id));
  // ... then the ways people say a date or name a POD, which the shared search does not cover.
  for (const j of jobs) {
    if (hit.has(j.id)) continue;
    const p = byJob.get(j.id)!;
    const [y, m, d] = j.date.split("-").map(Number);
    const hay = [
      p.id, p.read?.recipient, p.scan, fmtLong(j.date), fmtWeekday(j.date), fmtDay(j.date), d + " " + MONTHS[m - 1], MONTHS[m - 1] + " " + y,
      d + "/" + m + "/" + y, String(d).padStart(2, "0") + "/" + String(m).padStart(2, "0") + "/" + y,
    ].filter(Boolean).join(" ").toLowerCase();
    const base = [j.id, j.eurekaId, j.ref, j.delivery.name, j.delivery.town, j.delivery.county, j.recipient, j.date, custOf(s, j.customerId)?.name]
      .filter(Boolean).join(" ").toLowerCase();
    if (words.every((w) => hay.includes(w) || base.includes(w))) hit.add(j.id);
  }
  return [...hit].map((id) => rowOf(s, byJob.get(id))!).filter(Boolean).sort(newestFirst);
}

/* ── session state the store does not hold ─────────────────────────────── */

export type Outcome = { kind: "rescan" | "cs" | "note"; at: string; text: string };
export type PickedFile = { name: string; url?: string };

export const useOutcomes = () => usePersist<Record<string, Outcome[]>>("pod.outcomes", {});
export const addOutcome = (podId: string, o: Outcome) =>
  setPersist<Record<string, Outcome[]>>("pod.outcomes", (prev) => ({ ...prev, [podId]: (prev[podId] || []).concat(o) }));
export const usePicked = () => usePersist<Record<string, PickedFile>>("pod.files", {});
export const noteOf = (outs: Outcome[] | undefined) => outs?.filter((o) => o.kind === "note").slice(-1)[0]?.text;
/** Which item Received and Exceptions have open. */
export const useRecSel = () => usePersist<string | null>("pod.recSel", null);
export const useExcSel = () => usePersist<string | null>("pod.excSel", null);
export const selectReceived = (id: string) => setPersist<string | null>("pod.recSel", id);
export const selectException = (id: string) => setPersist<string | null>("pod.excSel", id);

/** A hidden file input: the person picks an image of the signed docket. It stays in this browser
    (an object URL for the preview); nothing is uploaded anywhere. The scan itself is simulated. */
export function useScanPicker(after?: (podId: string) => void) {
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<string | null>(null);
  const [, setFiles] = usePicked();
  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    const id = target.current;
    e.target.value = "";
    target.current = null;
    if (!f || !id) return;
    const url = f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined;
    setFiles((prev) => ({ ...prev, [id]: { name: f.name, url } }));
    scanPod(id, f.name);
    toast("Scan read from " + f.name, "Kept in this browser only, nothing was uploaded. It is in Received for a check.");
    selectReceived(id);
    after?.(id);
  };
  return {
    pick: (podId: string) => {
      target.current = podId;
      input.current?.click();
    },
    input: <input ref={input} type="file" accept="image/*,.pdf" hidden onChange={onChange} aria-hidden="true" tabIndex={-1} />,
  };
}

/* ── marks ────────────────────────────────────────────────────────────── */

export type Mark = "ok" | "bad" | "check";
const MARK_LABEL: Record<Mark, string> = { ok: "Matches", bad: "Does not match", check: "Worth a check" };

export function MarkIcon({ mark }: { mark: Mark }) {
  return (
    <span className={"pd-mark is-" + mark} role="img" aria-label={MARK_LABEL[mark]} title={MARK_LABEL[mark]}>
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={mark === "ok" ? "m5 12.5 4.2 4.2L19 7" : mark === "bad" ? "M7 7l10 10M17 7 7 17" : "M12 6.5v7M12 17.6v.01"} />
      </svg>
    </span>
  );
}

/* ── scan preview ─────────────────────────────────────────────────────── */

const GOOD = /^(received in good order|no damage noted|received)$/i;
export const conditionNoted = (c?: string) => !!c && !GOOD.test(c.trim());
export const noPrintedName = (p: Pod) => p.read?.recipient === "Signature only";

/** The signed return copy as scanned: the customer's docket with the demo signature Pulse read. */
export function ScanPreview({ row }: { row: PodRow }) {
  const { pod, job, c } = row;
  const [files] = usePicked();
  const file = files[pod.id];
  const [view, setView] = useState<"read" | "image">("read");
  if (pod.kind === "electronic") return <EPod row={row} />;
  const r = pod.read;
  const noName = noPrintedName(pod);
  const signed = r ? { recipient: noName ? job.recipient || "Signed" : r.recipient, signedAt: r.signedAt } : undefined;
  const showImage = view === "image" && !!file?.url;
  // What the consignee wrote on the docket goes above the signature line, in their hand.
  const note = r && conditionNoted(r.condition) ? r.condition : null;
  return (
    <div className="pd-scan">
      <div className="pd-scan-head">
        <span className="pd-file">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6.4 3.6h8l4.2 4.2v11a1.6 1.6 0 0 1-1.6 1.6H6.4a1.6 1.6 0 0 1-1.6-1.6V5.2a1.6 1.6 0 0 1 1.6-1.6Z M14 3.8v4.4h4.4" />
          </svg>
          <span>
            <b>{pod.scan || "Signed return copy"}</b>
            <small>
              {pod.pages || 1} page{(pod.pages || 1) === 1 ? "" : "s"}
              {pod.scannedAt ? ", scanned " + fmtStamp(pod.scannedAt) : ""}
              {pod.scannedBy ? " by " + pod.scannedBy : ""}
            </small>
          </span>
        </span>
        {file?.url && (
          <Seg size="sm" label="Which copy to show" value={view} onPick={(v) => setView(v as "read" | "image")}
            items={[{ id: "read", label: "Read copy" }, { id: "image", label: "Your image" }]} />
        )}
      </div>
      {showImage ? (
        <figure className="pd-img">
          <img src={file!.url} alt={"The image you picked for " + job.ref} />
          <figcaption>{file!.name}: kept in this browser only, nothing was uploaded.</figcaption>
        </figure>
      ) : (
        <div
          className={cls("pd-paper", noName && "is-noname", note && "has-note")}
          style={note ? ({ "--pd-note": JSON.stringify(note) } as CSSProperties) : undefined}
          title={note ? "Written on the docket: " + note : undefined}
        >
          <DocketPaper job={job} customer={c} copy="return" signed={signed} />
        </div>
      )}
    </div>
  );
}

/** An electronic POD captured on the driver's handset (customers without their own docket). */
export function EPod({ row }: { row: PodRow }) {
  const { pod, job, c } = row;
  const r = pod.read;
  const name = r?.recipient || job.recipient || "Signed";
  return (
    <article className="pd-epod" aria-label={"Electronic POD for " + job.ref}>
      <span className="pd-epod-demo" aria-hidden="true">DEMO</span>
      <header>
        <b>Electronic proof of delivery</b>
        <small>Captured on the driver's handset, held on the Eureka job</small>
      </header>
      <div className="pd-epod-grid">
        <div><small>Customer</small><b>{c?.name}</b></div>
        <div><small>Reference</small><b>{job.ref}</b></div>
        <div><small>Carrier job</small><b>{job.eurekaId || job.id}</b></div>
        <div><small>Pallets</small><b>{r?.pallets ?? job.pallets}</b></div>
        <div className="is-wide"><small>Delivered to</small><b>{placeLines(job.delivery).join(", ")}</b></div>
      </div>
      <div className="pd-epod-sig">
        <span className="pd-epod-box"><em className="op-paper-sig">{name.split(" ")[0]}</em></span>
        <span>
          <b>{name}</b>
          <small>{r?.signedAt ? fmtStamp(r.signedAt) : ""}{r?.condition ? ", " + r.condition.toLowerCase() : ""}</small>
        </span>
      </div>
      <p className="pd-epod-note">Demo signature for illustration.</p>
    </article>
  );
}

/* ── what Pulse read, against the job ─────────────────────────────────── */

export interface CmpRow {
  label: string;
  read: ReactNode;
  job: ReactNode;
  mark: Mark;
}

export function compareRows(row: PodRow): CmpRow[] {
  const { pod, job } = row;
  const r = pod.read;
  if (!r) return [];
  const noName = noPrintedName(pod);
  const sameDay = ymdOf(r.signedAt) === job.date;
  return [
    { label: "Reference", read: r.ref, job: job.ref, mark: r.ref === job.ref ? "ok" : "bad" },
    {
      label: "Pallets", read: r.pallets, job: job.pallets,
      mark: r.pallets === job.pallets ? "ok" : "bad",
    },
    {
      label: "Delivery", read: "Signed " + fmtStamp(r.signedAt),
      job: <>{fmtDay(job.date)}{job.window ? ", " + job.window : ""}<small>{job.delivery.name}, {job.delivery.town}</small></>,
      mark: sameDay ? "ok" : "check",
    },
    {
      label: "Recipient", read: noName ? "No printed name" : r.recipient,
      job: job.recipient ? <>{job.recipient}<small>On the driver's handset</small></> : "Not recorded",
      mark: noName ? "bad" : !job.recipient || job.recipient === r.recipient ? "ok" : "check",
    },
    {
      label: "Condition", read: r.condition, job: "Nothing noted",
      mark: conditionNoted(r.condition) ? "check" : "ok",
    },
  ];
}

const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);

export function Compare({ row }: { row: PodRow }) {
  const rows = compareRows(row);
  const r = row.pod.read;
  if (!r) return null;
  const ok = rows.filter((x) => x.mark === "ok").length;
  const issues = rows.filter((x) => x.mark !== "ok").map((x) => x.label.toLowerCase());
  return (
    <div className="pd-cmp-wrap">
      <div className="pd-cmp-head">
        <div>
          <b>What Pulse read</b>
          <small>
            {ok} of {rows.length} match the job{issues.length ? ". Look at the " + listOf(issues) + "." : "."}
          </small>
        </div>
        <Chip tone={r.conf === "high" ? "ok" : "warn"} dot>
          {r.conf === "high" ? "High confidence" : "Read with doubt"}
        </Chip>
      </div>
      <div className="pd-cmp" role="table" aria-label="Scan compared with the job">
        <div className="is-h" role="row">
          <span role="columnheader">Field</span>
          <span role="columnheader">Read from scan</span>
          <span role="columnheader">Job {row.job.id}</span>
          <span role="columnheader" aria-label="Result" />
        </div>
        {rows.map((x) => (
          <div key={x.label} role="row" className={"is-" + x.mark}>
            <span role="cell">{x.label}</span>
            <span role="cell">{x.read}</span>
            <span role="cell">{x.job}</span>
            <span role="cell"><MarkIcon mark={x.mark} /></span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── the prepared customer reply (never sent) ─────────────────────────── */

export function replyText(row: PodRow) {
  const { pod, job, c } = row;
  const r = pod.read;
  const first = (c?.contact.name || "").split(" ")[0] || "there";
  const pallets = (n: number) => n + (n === 1 ? " pallet" : " pallets");
  const who = r ? (noPrintedName(pod) ? "signed for on delivery" : "signed for by " + r.recipient) : job.recipient ? "signed for by " + job.recipient : "signed for on delivery";
  const cond = r?.condition || "";
  const load = /^signed for/i.test(cond) ? cond + "." : "Signed for " + pallets(r?.pallets ?? job.pallets) + (cond && !/^received$/i.test(cond) ? ", " + cond.toLowerCase() : "") + ".";
  const subject = "Signed POD for " + job.ref + ", delivered " + fmtLong(job.date);
  const body = [
    "Hi " + first + ",",
    "Please find attached the signed proof of delivery for your reference " + job.ref + ".",
    "Delivered to " + job.delivery.name + ", " + job.delivery.town + " on " + fmtWeekday(job.date) + (r?.signedAt || job.deliveredAt ? " at " + fmtTime(r?.signedAt || job.deliveredAt || "") : "") + ", " + who + ". " + load,
    "Our job number is " + (job.eurekaId || job.id) + " if you need to quote it.",
    "Kind regards,\n" + OWNER_NAME + "\nCappoquin Logistics, Dungarvan",
  ];
  const attachment = pod.kind === "paper" ? pod.scan || job.ref + "_signed_docket.pdf" : "POD_" + job.ref + "_electronic.pdf";
  return { subject, body, attachment, to: c?.contact.email || "", toName: c?.contact.name || "" };
}

export function prepareReply(row: PodRow) {
  preparePodReply(row.pod.id);
  toast("Customer response prepared for " + row.job.ref, "Simulated: nothing was sent to " + (row.c?.contact.email || "the customer") + ".");
}

export function ReplyDraft({ row }: { row: PodRow }) {
  const { pod } = row;
  if (!pod.reply) return null;
  const m = replyText(row);
  const copy = () => {
    const text = "To: " + m.toName + " <" + m.to + ">\nSubject: " + m.subject + "\n\n" + m.body.join("\n\n");
    const done = () => toast("Email text copied", "Paste it into your own email to send it.");
    const fail = () => toast("Could not copy the text", "Select it in the draft and copy it instead.");
    try {
      if (!navigator.clipboard) return fail();
      navigator.clipboard.writeText(text).then(done, fail);
    } catch {
      fail();
    }
  };
  return (
    <section className="pd-mail" aria-label="Prepared customer response">
      <div className="pd-mail-top">
        <Chip tone="warn" dot>Prepared, not sent: simulated</Chip>
        <span>Prepared {fmtStamp(pod.reply.at)}</span>
      </div>
      <dl className="pd-mail-meta">
        <div><dt>From</dt><dd>Cappoquin Logistics &lt;transport@cappoquinlogistics.example&gt;</dd></div>
        <div><dt>To</dt><dd>{m.toName} &lt;{pod.reply.to || m.to}&gt;</dd></div>
        <div><dt>Subject</dt><dd><b>{m.subject}</b></dd></div>
      </dl>
      <div className="pd-mail-body">
        {m.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <div className="pd-mail-foot">
        <span className="pd-file is-att">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m20 11.5-7.8 7.8a5 5 0 0 1-7.1-7.1l8.2-8.2a3.3 3.3 0 0 1 4.7 4.7l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.5-7.5" />
          </svg>
          <span>
            <b>{m.attachment}</b>
            <small>Signed POD, demo copy</small>
          </span>
        </span>
        <Btn size="sm" variant="ghost" onClick={copy}>Copy text</Btn>
      </div>
      <SimNote>Pulse prepared this reply. Nothing was sent: send it from your own email when you are happy with it.</SimNote>
    </section>
  );
}

/* ── after a POD goes on the job ──────────────────────────────────────── */

export function DonePanel({ row, note }: { row: PodRow; note?: string }) {
  const { pod, job } = row;
  return (
    <div className="pd-done-wrap">
      <div className="pd-done">
        <MarkIcon mark="ok" />
        <div>
          <b>Signed POD attached to {job.id}</b>
          <p>
            {job.eurekaId ? "Eureka " + job.eurekaId + " (simulated). " : ""}
            {job.invoiced ? "Already invoiced in Sage batch " + job.invoiced.batch + "." : job.price ? "Price and POD are both on the job, so it is ready to invoice." : "The POD no longer holds this job back. It still needs a price before it can be invoiced."}
          </p>
          {note && <p className="pd-done-note">Accepted with a note: {note}</p>}
        </div>
      </div>
      {pod.reply ? (
        <ReplyDraft row={row} />
      ) : (
        <div className="pd-actions">
          <Btn variant="primary" onClick={() => prepareReply(row)}>Prepare customer response</Btn>
          <span className="pd-hint">Drafts an email to {row.c?.contact.name || "the customer"} with the signed POD attached. Simulated.</span>
        </div>
      )}
    </div>
  );
}

/* ── POD facts ────────────────────────────────────────────────────────── */

export function podFacts(row: PodRow, note?: string): [ReactNode, ReactNode][] {
  const { pod, job, c } = row;
  const r = pod.read;
  const rows: [ReactNode, ReactNode][] = [
    ["Recipient", r ? (noPrintedName(pod) ? "Signed, no printed name" : r.recipient) : job.recipient || "Not recorded"],
    ["Signed", r?.signedAt ? fmtWeekday(ymdOf(r.signedAt)) + " " + ymdOf(r.signedAt).slice(0, 4) + " at " + fmtTime(r.signedAt) : job.deliveredAt ? fmtStamp(job.deliveredAt) : fmtLong(job.date)],
    ["Delivery reference", job.ref],
    ["Customer", c?.name],
    ["Delivered to", placeLines(job.delivery).join(", ")],
    ["Load", (r?.pallets ?? job.pallets) + " pallets" + (r?.condition ? ", " + r.condition.toLowerCase() : "")],
    ["Pulse job", job.id],
    ["Eureka job", job.eurekaId ? job.eurekaId + " (simulated)" : "Not in Eureka yet"],
    ["POD record", pod.id + (pod.kind === "paper" ? ", paper docket scanned" : ", electronic")],
  ];
  if (pod.kind === "paper" && pod.scan) rows.push(["Scan", pod.scan + (pod.scannedAt ? ", " + fmtStamp(pod.scannedAt) : "") + (pod.scannedBy ? " by " + pod.scannedBy : "")]);
  if (pod.attachedAt) rows.push(["Attached", fmtStamp(pod.attachedAt)]);
  if (job.invoiced) rows.push(["Invoiced", "Sage batch " + job.invoiced.batch + ", " + fmtStamp(job.invoiced.at) + " (simulated)"]);
  if (note) rows.push(["Note", note]);
  return rows;
}

export function PodFacts({ row, note }: { row: PodRow; note?: string }) {
  return <Facts rows={podFacts(row, note)} />;
}

/* ── download: a self-contained HTML rendering marked DEMO, made in the browser ── */

const esc = (x: unknown) => String(x ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

export function podHtml(row: PodRow, note?: string): string {
  const { pod, job, c } = row;
  const r = pod.read;
  const name = r ? (noPrintedName(pod) ? job.recipient || "" : r.recipient) : job.recipient || "";
  const facts = podFacts(row, note).map(([k, v]) => [String(k), typeof v === "string" || typeof v === "number" ? String(v) : ""]);
  return `<!doctype html>
<html lang="en-IE"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>POD ${esc(job.ref)} (DEMO)</title>
<style>
body{margin:0;padding:32px 16px;background:#f3f4f6;color:#1d2430;font:14px/1.5 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif}
.sheet{position:relative;overflow:hidden;max-width:720px;margin:0 auto;padding:32px;background:#fff;border:1px solid #d9dde3;border-radius:6px}
.demo{position:absolute;right:-52px;top:30px;transform:rotate(35deg);padding:4px 60px;background:#fbe9e7;color:#a3231c;font-size:12px;font-weight:700;letter-spacing:.2em}
h1{margin:0 0 4px;font-size:21px}
.sub{margin:0 0 22px;color:#5b6472}
table{width:100%;border-collapse:collapse}
th,td{padding:9px 0;border-bottom:1px solid #e6e9ee;text-align:left;vertical-align:top}
th{width:34%;font-weight:500;color:#5b6472}
.sig{display:flex;gap:28px;margin-top:26px}
.sig div{flex:1}
.sig small{display:block;font-size:11px;color:#6a7280;text-transform:uppercase;letter-spacing:.06em}
.line{height:42px;display:flex;align-items:flex-end;border-bottom:1px solid #1d2430;color:#1f3c78}
.hand{font:17px "Bradley Hand","Segoe Print",cursive}
.script{font:italic 26px "Snell Roundhand","Brush Script MT",cursive}
.note{margin-top:26px;padding:12px 14px;border-radius:4px;background:#fbe9e7;color:#7a1d17;font-size:13px}
.foot{margin-top:12px;font-size:12px;color:#6a7280}
</style></head>
<body><div class="sheet"><div class="demo">DEMO</div>
<h1>Proof of delivery</h1>
<p class="sub">Cappoquin Logistics, carrier for ${esc(c?.name)}. Demo rendering of the signed POD on file.</p>
<table>${facts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>
<div class="sig">
<div><small>Received by (print name)</small><div class="line hand">${esc(noPrintedName(pod) ? "" : name)}</div></div>
<div><small>Signature</small><div class="line script">${esc(name.split(" ")[0])}</div></div>
<div><small>Date and time</small><div class="line hand">${esc(r?.signedAt ? fmtStamp(r.signedAt) : job.deliveredAt ? fmtStamp(job.deliveredAt) : "")}</div></div>
</div>
<div class="note"><b>DEMO.</b> Fictional data and a demo signature, drawn by the Pulse demo for illustration. The physical signed docket is the record of delivery. This file is not a delivery confirmation.</div>
<p class="foot">Made in the browser on ${esc(fmtStamp(new Date().toISOString()))}. Nothing was uploaded or sent.</p>
</div></body></html>`;
}

export function downloadPod(row: PodRow, note?: string) {
  const name = row.pod.id + "_" + row.job.ref + "_DEMO.html";
  const url = URL.createObjectURL(new Blob([podHtml(row, note)], { type: "text/html" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast("Downloaded " + name, "A demo rendering made in your browser. The signed paper docket stays the record.");
}
