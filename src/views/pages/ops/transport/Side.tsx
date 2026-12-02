/* The right pane of Job intake: what Pulse made of the selected email and the one thing to do
   next. Before processing: one button. After: the drafted fields with their source and
   confidence, the checks, and Approve. Dockets for API jobs, resends and API batches get their
   own cards. Every system touch is simulated. */

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Btn, Chip, IconBtn, Menu, Card, type MenuItem } from "../../../../components/ui";
import {
  useOps, getOps, setUi, openOps, processInbound, editDraftField, parseWeight, askCustomer, approveDraft, rejectDraft,
  attachToExisting, closeDuplicate, markRead, type ApproveResult,
} from "../../../../ops/store";
import { suggestRoute } from "../../../../ops/derive";
import { fmtDay, fmtStamp, fmtWeekday, kg, num } from "../../../../ops/time";
import type { Customer, Draft, Field, Inbound, Job, OpsState } from "../../../../ops/types";
import { Facts, JobLink, JobStatusChip, SimNote, SysTag, custOf, placeLines, placeOneLine, toast } from "../kit";
import {
  Compare, I, Steps, agoText, blockersOf, cls, firstName, plural, prettyDate, reducedMotion, useReveal, weightLine, type Step,
} from "./parts";

/* Approvals played this session, so leaving and coming back shows the finished steps. */
const approvals = new Map<string, { res: ApproveResult; played: boolean }>();

export function SidePane({ ib }: { ib: Inbound }) {
  const s = useOps();
  if (ib.kind === "api") return <ApiSummary ib={ib} />;
  const draft = ib.draftId ? s.drafts.find((d) => d.id === ib.draftId) : undefined;
  if (ib.state === "booked" && ib.jobId) return <BookedPanel ib={ib} />;
  if (!draft) return ib.extraction ? <ProcessPanel ib={ib} /> : <NothingToRead ib={ib} />;
  const dup = draft.issues.some((i) => i.key === "duplicate") || ib.state === "matched" || ib.state === "duplicate";
  if (dup && (ib.scenario === "api-docket" || ib.state === "matched")) return <MatchPanel ib={ib} />;
  if (dup) return <DuplicatePanel ib={ib} />;
  if (draft.status === "rejected" || ib.state === "done") return <RejectedPanel ib={ib} draft={draft} />;
  return <DraftPanel ib={ib} draft={draft} />;
}

/* ── before processing ────────────────────────────────────────────────── */

function ProcessPanel({ ib }: { ib: Inbound }) {
  const s = useOps();
  const c = custOf(s, ib.customerId);
  const [running, setRunning] = useState(false);
  const docket = ib.attachments.find((a) => a.kind === "docket");
  const steps: Step[] = [
    { text: "Reading the email from " + ib.from, sys: "email" },
    ...(docket ? [{ text: "Reading " + docket.name, sys: "pulse" }] : []),
    { text: "Matching the " + (c?.short || "customer") + " account and checking for duplicates", sys: "eureka" },
  ];
  const hint =
    ib.scenario === "api-docket" ? "The Docket Agent thinks this is the docket for a job Corrán's API already created." :
    ib.scenario === "duplicate" ? "This looks like a booking that already exists. Pulse will check before drafting anything." :
    ib.scenario === "missing-weight" ? "The email gives no weight. Pulse will hold the draft rather than guess one." : null;
  return (
    <Card className="tr-side-card" title="Job draft" meta="Not read yet">
      <div className="tr-process">
        <p>
          The Job Intake Agent reads the email{docket ? " and the attached docket" : ""}, fills in the job and shows where every value came from.
          Nothing reaches Eureka until you approve it.
        </p>
        {hint && (
          <div className="tr-hint">
            <I d="info" />
            <span>{hint}</span>
          </div>
        )}
        {running ? (
          <ReadingSteps steps={steps} onDone={() => run(ib)} />
        ) : (
          <Btn variant="primary" className="tr-wide" onClick={() => setRunning(true)}>
            Process incoming email
          </Btn>
        )}
      </div>
    </Card>
  );
}

function ReadingSteps({ steps, onDone }: { steps: Step[]; onDone: () => void }) {
  const done = useReveal(steps.length, true, 300);
  const fired = useRef(false);
  useEffect(() => {
    if (done >= steps.length && !fired.current) {
      fired.current = true;
      onDone();
    }
  }, [done, steps.length, onDone]);
  return <Steps steps={steps} done={done} />;
}

function run(ib: Inbound) {
  if (!processInbound(ib.id)) return toast("Nothing to read in this email");
  const after = processedSummary(ib.id);
  toast(after.title, after.sub);
}

/** What processing found, read straight from the store after the action committed. */
function processedSummary(inboundId: string): { title: string; sub?: string } {
  const s = getOps();
  const ib = s.inbound.find((i) => i.id === inboundId)!;
  const d = s.drafts.find((x) => x.id === ib.draftId);
  const ref = d?.fields.find((f) => f.key === "ref")?.value || ib.extraction?.ref || "";
  if (ib.state === "matched") return { title: "Matched to API job " + ref, sub: "No new job will be created" };
  if (ib.state === "duplicate") return { title: "Possible duplicate of " + ref, sub: "Already booked. No second job" };
  if (!d) return { title: "Email read" };
  const high = d.fields.filter((f) => f.conf === "high").length;
  if (ib.state === "exception") return { title: "Draft " + ref + " held", sub: blockersOf(d).map((b) => b.text.split(".")[0]).join(", ") };
  return { title: "Draft " + ref + " ready for review", sub: high + " of " + d.fields.length + " fields read with confidence" };
}

/* ── the draft ────────────────────────────────────────────────────────── */

function DraftPanel({ ib, draft }: { ib: Inbound; draft: Draft }) {
  const s = useOps();
  const c = custOf(s, ib.customerId);
  const [editKey, setEditKey] = useState<string | null>(null);
  const pallets = Number(draft.fields.find((f) => f.key === "pallets")?.value) || ib.extraction?.pallets || 0;
  const blockers = blockersOf(draft);
  const notes = draft.issues.filter((i) => !i.blocking);
  const high = draft.fields.filter((f) => f.conf === "high").length;
  const ref = draft.fields.find((f) => f.key === "ref")?.value || "";
  const weight = draft.fields.find((f) => f.key === "weight");
  const weightMissing = !!weight && (weight.conf === "missing" || !weight.value.trim());

  const ask = () => {
    askCustomer(ib.id, "pallet weights");
    toast("Reply prepared for " + ib.from, "Not sent: simulated");
  };
  const approve = () => {
    const res = approveDraft(draft.id);
    if (!res) return toast("Not approved", "Something on the draft still needs a look");
    approvals.set(ib.id, { res, played: false });
    toast(ref + " booked as " + res.jobId, "Eureka " + res.eurekaId + " (simulated)");
  };
  const reject = () => {
    rejectDraft(draft.id);
    toast("Draft " + ref + " rejected", "No job created. The email is filed as done");
  };
  const menu: MenuItem[] = [
    ...(weightMissing && !ib.asked ? [{ label: "Ask customer for weights", icon: <I d="reply" />, onSelect: ask }] : []),
    { label: "Customer record", icon: <I d="link" />, onSelect: () => openOps("Customers", { customerId: ib.customerId }) },
    "divider",
    { label: "Reject draft", icon: <I d="x" />, danger: true, onSelect: reject },
  ];

  return (
    <Card
      className="tr-side-card"
      title="Job draft"
      meta={"Read by the Job Intake Agent " + agoText(draft.createdAt) + ". " + high + " of " + draft.fields.length + " fields read with confidence."}
      actions={
        <>
          {blockers.length ? <Chip tone="bad">Held</Chip> : <Chip tone="ok">Ready</Chip>}
          <Menu
            align="end"
            label="Draft actions"
            items={menu}
            trigger={(open, toggle) => (
              <IconBtn label="More draft actions" aria-expanded={open} onClick={toggle}>
                <I d="more" size={16} w={2.6} />
              </IconBtn>
            )}
          />
        </>
      }
    >
      <div className="tr-fields">
        {draft.fields.map((f) => (
          <FieldRow
            key={f.key}
            f={f}
            draft={draft}
            pallets={pallets}
            editing={editKey === f.key}
            onEdit={(on) => setEditKey(on ? f.key : null)}
            missingWeightActions={f.key === "weight" && weightMissing ? { asked: !!ib.asked, onAsk: ask } : undefined}
          />
        ))}
      </div>

      <div className="tr-checks">
        {blockers.map((b) => (
          <div key={"b" + b.key} className="tr-check is-block">
            <I d="alert" />
            <span>{b.text}</span>
          </div>
        ))}
        {notes.map((n) => (
          <div key={"n" + n.key} className="tr-check">
            <I d="info" />
            <span>{n.text}</span>
          </div>
        ))}
        {!blockers.length && !notes.length && (
          <div className="tr-check is-ok">
            <I d="check" />
            <span>Every transport-critical field is filled in and nothing needs a look.</span>
          </div>
        )}
      </div>

      {ib.asked && c && <PreparedReply ib={ib} c={c} />}

      <div className="tr-approve">
        <Btn variant="primary" className="tr-wide" disabled={blockers.length > 0} onClick={approve}>
          Approve and create job
        </Btn>
        <span className="tr-approve-note">
          {blockers.length
            ? plural(blockers.length, "thing") + " to settle before this can be approved."
            : "Creates the transport record, submits it to Eureka and attaches the customer's documents."}
        </span>
      </div>
      <SimNote>Eureka submission is simulated in this demo. Nothing is sent to a live system.</SimNote>
    </Card>
  );
}

function FieldRow({ f, draft, pallets, editing, onEdit, missingWeightActions }: {
  f: Field;
  draft: Draft;
  pallets: number;
  editing: boolean;
  onEdit: (on: boolean) => void;
  missingWeightActions?: { asked: boolean; onAsk: () => void };
}) {
  const editable = f.key !== "customer" && f.key !== "docs";
  const multi = f.key === "collection" || f.key === "delivery" || f.key === "instructions";
  const missing = f.conf === "missing" || !f.value.trim();
  const isWeight = f.key === "weight";
  const [text, setText] = useState(f.value);
  useEffect(() => {
    if (editing) setText(isWeight && missing ? "" : f.value);
  }, [editing]); // eslint-disable-line react-hooks/exhaustive-deps

  const preview = isWeight ? parseWeight(text, pallets) : null;
  const canSave = text.trim().length > 0 && (!isWeight || preview != null) && text.trim() !== f.value.trim();
  const save = () => {
    if (!canSave) return;
    const v = text.trim();
    editDraftField(draft.id, f.key, v);
    onEdit(false);
    toast(f.label + " updated", isWeight && preview != null ? weightLine(v, pallets, preview) || undefined : "Marked as edited on the draft");
  };
  const keys = (e: ReactKeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onEdit(false);
    } else if (e.key === "Enter" && (!multi || e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      save();
    }
  };

  const display =
    missing ? (isWeight ? "Not given" : "Missing") :
    f.key === "date" ? prettyDate(f.value) : f.value;
  const total = isWeight && !missing && (f.conf === "edited" || !/=/.test(f.value)) ? weightLine(f.value, pallets, draft.totalKg) : null;

  return (
    <div className={cls("tr-field", missing && "is-missing", f.conf === "edited" && "is-edited", editing && "is-editing")}>
      <div className="tr-field-label">{f.label}</div>
      <div className="tr-field-body">
        {editing ? (
          <div className="tr-editor">
            {multi ? (
              <textarea value={text} rows={f.key === "instructions" ? 2 : 4} onChange={(e) => setText(e.target.value)} onKeyDown={keys} autoFocus aria-label={f.label} />
            ) : (
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={keys}
                autoFocus
                aria-label={f.label}
                placeholder={isWeight ? "1,200 kg or 400 kg per pallet" : undefined}
              />
            )}
            {isWeight && (
              <p className={cls("tr-editor-read", preview == null && text.trim() && "is-bad")}>
                {preview != null ? "Reads as " + weightLine(text, pallets, preview) : text.trim() ? "No weight in that yet. Try 1,200 kg or 400 kg per pallet." : "Type the total, or the weight per pallet."}
              </p>
            )}
            <div className="tr-editor-btns">
              <Btn size="sm" variant="primary" disabled={!canSave} onClick={save}>
                Save
              </Btn>
              <Btn size="sm" variant="ghost" onClick={() => onEdit(false)}>
                Cancel
              </Btn>
              {multi && <span className="tr-editor-kbd">Ctrl Enter saves</span>}
            </div>
          </div>
        ) : (
          <div className="tr-field-value">{display}</div>
        )}
        {total && !editing && <div className="tr-field-total">{total}</div>}
        {!editing && (
          <div className="tr-field-meta">
            <span>{f.conf === "edited" ? "Edited on the draft" : f.source}</span>
            {f.conf === "inferred" && <Chip tone="info">Inferred</Chip>}
            {f.conf === "edited" && <Chip tone="accent">Edited</Chip>}
            {missing && f.critical && <Chip tone="bad">Blocks approval</Chip>}
          </div>
        )}
        {!editing && f.note && f.conf !== "edited" && !(missing && f.critical) && <p className="tr-field-note">{f.note}</p>}
        {!editing && missingWeightActions && (
          <div className="tr-field-acts">
            {missingWeightActions.asked ? (
              <Chip tone="neutral">Reply prepared, not sent</Chip>
            ) : (
              <Btn size="sm" variant="primary" onClick={missingWeightActions.onAsk}>
                Ask customer for weights
              </Btn>
            )}
            <Btn size="sm" onClick={() => onEdit(true)}>
              Enter weight
            </Btn>
          </div>
        )}
      </div>
      {editable && !editing && !missingWeightActions ? (
        <IconBtn className="tr-edit" label={"Edit " + f.label.toLowerCase()} onClick={() => onEdit(true)}>
          <I d="edit" size={13} />
        </IconBtn>
      ) : (
        <span />
      )}
    </div>
  );
}

function PreparedReply({ ib, c }: { ib: Inbound; c: Customer }) {
  const x = ib.extraction;
  const lines = [
    "Hi " + firstName(ib.from) + ",",
    "Thanks for this. Before we book " + (x ? x.pallets + " pallets for " + x.delivery.name + ", " + x.delivery.town + " on " + fmtWeekday(x.date) : "the load") +
      ", could you send the weight per pallet or the total weight?",
    "We plan the vehicle on weight, so we will hold the booking until we have it.",
    "Thanks,\nTransport desk, Cappoquin Logistics",
  ];
  return (
    <div className="tr-reply">
      <div className="tr-reply-head">
        <I d="reply" />
        <span>
          Reply to <b>{c.contact.name}</b> &lt;{ib.fromEmail || c.contact.email}&gt;
        </span>
        <Chip tone="warn">Not sent: simulated</Chip>
      </div>
      <div className="tr-reply-body">
        {lines.map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </div>
      <div className="tr-reply-foot">Prepared {ib.asked ? agoText(ib.asked.at) : ""}. Pulse never sends email in this demo.</div>
    </div>
  );
}

/* ── docket for a job the customer's API already created ──────────────── */

function MatchPanel({ ib }: { ib: Inbound }) {
  const s = useOps();
  const job = ib.matchJobId ? s.jobs.find((j) => j.id === ib.matchJobId) : undefined;
  const c = custOf(s, ib.customerId);
  if (!job || !c) return <NothingToRead ib={ib} />;
  const attached = !!ib.jobId;
  const attach = () => {
    if (attachToExisting(ib.id)) toast("Docket attached to " + job.ref, "Added to " + job.id + ". No duplicate job created");
  };
  return (
    <Card className="tr-side-card" title={attached ? "Docket attached" : "Matches an existing job"} meta={attached ? "Filed against " + job.id : "No new job will be created"}>
      <div className={cls("tr-lead", attached ? "is-ok" : "is-info")}>
        <I d={attached ? "check" : "link"} />
        <p>
          {attached ? (
            <>
              Attached to API job <b>{job.ref}</b>. The docket travels with the load and no second job exists.
            </>
          ) : (
            <>
              Matches API job <b>{job.ref}</b>: same account, reference and delivery. No new job will be created.
            </>
          )}
        </p>
      </div>
      <Compare left="Docket by email" right="API job" rows={compareRows(ib, c, job)} />
      <ExistingJob job={job} s={s} />
      <div className="tr-approve">
        {attached ? (
          <>
            <Btn variant="primary" onClick={() => setUi({ jobId: job.id })}>
              Open job
            </Btn>
            <Btn onClick={() => openOps("Dispatch", { dispatchRoute: job.routeId || null, jobId: null })}>Open in Dispatch</Btn>
          </>
        ) : (
          <Btn variant="primary" className="tr-wide" onClick={attach}>
            Attach docket to existing job
          </Btn>
        )}
      </div>
      {!attached && <SimNote>Corrán's job already lives in Eureka. Pulse adds the docket to it; nothing is resubmitted.</SimNote>}
    </Card>
  );
}

/* ── the same booking sent again ──────────────────────────────────────── */

function DuplicatePanel({ ib }: { ib: Inbound }) {
  const s = useOps();
  const job = ib.matchJobId ? s.jobs.find((j) => j.id === ib.matchJobId) : undefined;
  const c = custOf(s, ib.customerId);
  if (!job || !c) return <NothingToRead ib={ib} />;
  const closed = !!ib.jobId;
  const how = job.source === "portal" ? "through the portal" : job.source === "api" ? "by API" : "by email";
  const close = () => {
    closeDuplicate(ib.id);
    toast("Closed as duplicate", "Filed against " + job.id + ". No second job");
  };
  return (
    <Card className="tr-side-card" title={closed ? "Closed as duplicate" : "Possible duplicate"} meta={closed ? "Filed against " + job.id : "Already booked " + how}>
      <div className={cls("tr-lead", closed ? "is-ok" : "is-warn")}>
        <I d={closed ? "check" : "alert"} />
        <p>
          {closed ? (
            <>
              Filed against <b>{job.ref}</b>. The original booking stands and no second job was created.
            </>
          ) : (
            <>
              {c.short} already booked <b>{job.ref}</b> {how} {fmtStamp(job.receivedAt).toLowerCase()}. Same account, reference and delivery.
            </>
          )}
        </p>
      </div>
      <Compare left="This email" right="Existing job" rows={compareRows(ib, c, job)} />
      <ExistingJob job={job} s={s} />
      <div className="tr-approve">
        {closed ? (
          <Btn variant="primary" onClick={() => setUi({ jobId: job.id })}>
            Open job
          </Btn>
        ) : (
          <>
            <Btn variant="primary" className="tr-wide" onClick={close}>
              Close as duplicate
            </Btn>
            <Btn onClick={() => setUi({ jobId: job.id })}>Open existing job</Btn>
          </>
        )}
      </div>
    </Card>
  );
}

function compareRows(ib: Inbound, c: Customer, job: Job): [string, string, string][] {
  const x = ib.extraction;
  if (!x) return [];
  return [
    ["Account", c.accountRef, c.accountRef],
    ["Reference", x.ref, job.ref],
    ["Delivery", placeOneLine(x.delivery), placeOneLine(job.delivery)],
    ["Date", fmtDay(x.date), fmtDay(job.date)],
    ["Pallets", String(x.pallets), String(job.pallets)],
    ["Weight", x.weightKg == null ? "Not given" : kg(x.weightKg), job.weightKg == null ? "Not given" : kg(job.weightKg)],
  ];
}

function ExistingJob({ job, s }: { job: Job; s: OpsState }) {
  const route = job.routeId ? s.routes.find((r) => r.id === job.routeId) : undefined;
  return (
    <div className="tr-existing">
      <div className="tr-existing-head">
        <span>Existing job</span>
        <JobStatusChip status={job.status} />
      </div>
      <Facts
        rows={[
          ["Pulse record", <JobLink job={job}>{job.id}</JobLink>],
          ["Eureka job", job.eurekaId ? <span className="tr-mono">{job.eurekaId}</span> : "Not submitted"],
          ["Created", (job.source === "api" ? "Customer API" : job.source === "portal" ? "Customer portal" : "Email") + ", " + fmtStamp(job.receivedAt)],
          ["Run", route ? route.code + " " + route.name : "Not on a run"],
          ["Docket", job.docs.required ? (job.docs.original ? "Received and attached" : "Not received yet") : "Not required"],
        ]}
      />
    </div>
  );
}

/* ── after approval: the steps, then where it goes next ───────────────── */

function BookedPanel({ ib }: { ib: Inbound }) {
  const s = useOps();
  const job = s.jobs.find((j) => j.id === ib.jobId);
  const rec = approvals.get(ib.id);
  const steps: Step[] | null = rec ? [...rec.res.steps, { text: "Activity log updated: approved by Thomas Kiely", sys: "pulse" }] : null;
  const [play] = useState(() => !!rec && !rec.played);
  useEffect(() => {
    if (rec) rec.played = true;
  }, [rec]);
  const done = useReveal(steps?.length || 0, play, 440);
  const finished = !steps || done >= steps.length;
  if (!job) return <NothingToRead ib={ib} />;
  const c = custOf(s, job.customerId);
  const route = job.routeId ? s.routes.find((r) => r.id === job.routeId) : undefined;
  const sug = !route ? suggestRoute(job, s) : null;
  const plan = () => openOps("Dispatch", { dispatchRoute: sug?.route.id ?? null, jobId: null });
  return (
    <Card
      className="tr-side-card"
      title={"Booked: " + job.ref}
      meta={job.id + (job.eurekaId ? ", Eureka " + job.eurekaId + " (simulated)" : "")}
      actions={<JobStatusChip status={job.status} />}
    >
      {steps && <Steps steps={steps} done={done} />}
      {finished && (
        <div className="tr-booked">
          <Facts
            rows={[
              ["Customer", c?.name],
              ["Delivery", placeLines(job.delivery).join(", ")],
              ["Requested", fmtDay(job.date) + (job.window ? ", " + job.window : "")],
              ["Load", plural(job.pallets, "pallet") + ", " + (job.weightKg == null ? "weight missing" : kg(job.weightKg))],
              ["Docket", job.docs.required ? job.docs.copies + " copies to travel, " + (job.docs.original ? "original attached" : "original not received") : "Not required"],
              ["Run", route ? route.code + " " + route.name : "Not on a run yet"],
            ]}
          />
          {route ? (
            <div className="tr-approve">
              <Btn variant="primary" onClick={() => setUi({ jobId: job.id })}>
                Open job
              </Btn>
              <Btn onClick={() => openOps("Dispatch", { dispatchRoute: route.id, jobId: null })}>Open in Dispatch</Btn>
            </div>
          ) : (
            <div className="tr-next">
              <div className="tr-next-text">
                {sug ? (
                  <>
                    <b>
                      Suggested run: {sug.route.code} {sug.route.name}
                    </b>
                    <span>{sug.why}. Pulse suggests; dispatch decides.</span>
                  </>
                ) : (
                  <>
                    <b>No run in {job.region} has room yet</b>
                    <span>Open Dispatch to place it by hand.</span>
                  </>
                )}
              </div>
              <div className="tr-next-btns">
                <Btn variant="primary" onClick={plan} icon={<I d="arrow" />}>
                  Plan on a run
                </Btn>
                <Btn onClick={() => setUi({ jobId: job.id })}>Open job</Btn>
              </div>
            </div>
          )}
          {!rec && job.inboundId === ib.id && (
            <p className="tr-foot">
              {job.history.find((h) => /approved|booked from email/i.test(h.text))?.text || "Booked from this email."}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}

/* ── an API batch: jobs already exist, nothing to approve ─────────────── */

function ApiSummary({ ib }: { ib: Inbound }) {
  const s = useOps();
  const c = custOf(s, ib.customerId);
  const jobs = batchJobs(ib, s);
  const pallets = jobs.reduce((t, j) => t + j.pallets, 0);
  const weight = jobs.reduce((t, j) => t + (j.weightKg || 0), 0);
  const needDocket = jobs.filter((j) => j.docs.required);
  const missing = needDocket.filter((j) => !j.docs.original);
  const waiting = missing
    .map((j) => ({ job: j, mail: s.inbound.find((m) => m.matchJobId === j.id && m.kind === "email" && !m.jobId) }))
    .find((x) => x.mail);
  return (
    <Card className="tr-side-card" title="Created by API" meta={"Nothing to approve. " + plural(jobs.length, "job") + " already in Eureka."}>
      <div className="tr-lead is-ok">
        <I d="check" />
        <p>
          {c?.short}'s integration created these jobs in Eureka directly. Pulse matched each one to its record, so nobody keys them in again.
        </p>
      </div>
      <Facts
        rows={[
          ["Source", <><SysTag sys="api" /> {ib.api?.endpoint}</>],
          ["Received", fmtStamp(ib.receivedAt)],
          ["Jobs", num(jobs.length)],
          ["Load", plural(pallets, "pallet") + ", " + kg(weight)],
          ["Dockets", needDocket.length ? needDocket.length - missing.length + " of " + needDocket.length + " received" : "Electronic POD, none expected"],
        ]}
      />
      {waiting && (
        <div className="tr-next">
          <div className="tr-next-text">
            <b>{waiting.job.ref}'s docket came in by email</b>
            <span>{waiting.mail!.subject}</span>
          </div>
          <div className="tr-next-btns">
            <Btn variant="primary" onClick={() => { setUi({ inboundId: waiting.mail!.id }); markRead(waiting.mail!.id); }}>
              Match its docket
            </Btn>
          </div>
        </div>
      )}
    </Card>
  );
}

export function batchJobs(ib: Inbound, s: OpsState): Job[] {
  const ids = [...new Set(ib.api?.jobIds || [])];
  return ids.map((id) => s.jobs.find((j) => j.id === id)).filter((j): j is Job => !!j);
}

/* ── odd cases ────────────────────────────────────────────────────────── */

function RejectedPanel({ ib, draft }: { ib: Inbound; draft: Draft }) {
  const ref = draft.fields.find((f) => f.key === "ref")?.value || ib.subject;
  return (
    <Card className="tr-side-card" title="Draft rejected" meta={ref}>
      <div className="tr-lead">
        <I d="x" />
        <p>No job was created from this email. It stays in the inbox, filed as done.</p>
      </div>
    </Card>
  );
}

function NothingToRead({ ib }: { ib: Inbound }) {
  const s = useOps();
  const job = ib.jobId ? s.jobs.find((j) => j.id === ib.jobId) : undefined;
  return (
    <Card className="tr-side-card" title="Nothing to draft" meta={ib.id}>
      <p className="tr-foot">{job ? "Linked to " + job.ref + "." : "Pulse found no job details in this message."}</p>
      {job && (
        <Btn variant="primary" onClick={() => setUi({ jobId: job.id })}>
          Open job
        </Btn>
      )}
    </Card>
  );
}
