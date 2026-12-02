/* Pricing queue: Thomas's evening run through the irregular deliveries. List on the left
   (derive().pricing.queue), the job in the middle, the price on the right. Saving goes through
   priceJob, which refuses empty or zero amounts; this page also refuses anything the parser
   could not read as one clear figure. Keys: Enter confirms, N next, S skip, V voice, Esc cancels. */

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Btn, Card, Chip, Empty } from "../../../../components/ui";
import { usePersist } from "../../../../components/usePersist";
import { derive, suggest } from "../../../../ops/derive";
import { OWNER_NAME } from "../../../../ops/seed";
import { getOps, logEvent, priceJob, setUi, unpriceJob, useOps } from "../../../../ops/store";
import { dayDiff, euro, fmtDay, fmtTime } from "../../../../ops/time";
import type { Job, PriceMethod } from "../../../../ops/types";
import { custOf, toast } from "../kit";
import { Ico, P } from "./icons";
import { JobPanel, loadShort } from "./JobPanel";
import { fmtAmount, parsePrice } from "./parse";
import { PricePanel, type VoiceCmd, type VoicePhase } from "./PricePanel";

const UNDO_MS = 8000;

interface UndoItem {
  jobId: string;
  ref: string;
  amount: number;
  key: number;
}

/* After a save the same button would price the next job on a stray Enter: let go of it.
   The typed field keeps focus, so Thomas can type the next price straight away. */
const blurButton = () => {
  const a = document.activeElement;
  if (a instanceof HTMLButtonElement) a.blur();
};

export function PricingQueue() {
  const s = useOps();
  const d = derive(s);
  const queue = d.pricing.queue;
  const [skipped, setSkipped] = usePersist<string[]>("ops.pricing.skipped", []);

  // A deep link (job drawer, Helios) may open a delivered job that is not irregular: show it on top.
  const linked = s.ui.pricingJob ? s.jobs.find((j) => j.id === s.ui.pricingJob) : undefined;
  const extra = linked && !linked.price && linked.status === "delivered" && !queue.some((q) => q.id === linked.id) ? linked : undefined;
  const list = useMemo(() => {
    const base = extra ? [extra, ...queue] : queue;
    const sk = new Set(skipped);
    return [...base.filter((j) => !sk.has(j.id)), ...base.filter((j) => sk.has(j.id))];
  }, [queue, extra, skipped]);
  const sel: Job | undefined = list.find((j) => j.id === s.ui.pricingJob) || list[0];
  const sg = sel ? suggest(sel, s) : null;
  const customer = sel ? custOf(s, sel.customerId) : undefined;
  const pricedTonight = d.pricing.pricedToday.filter((j) => j.irregular);
  const progress = pricedTonight.length / Math.max(1, pricedTonight.length + queue.length);

  /* ── voice (simulated) ─────────────────────────────────────────────── */
  const [phase, setPhase] = useState<VoicePhase>("idle");
  const [words, setWords] = useState<string[]>([]);
  const [shown, setShown] = useState(0);
  const [cmd, setCmd] = useState<VoiceCmd | null>(null);
  const timers = useRef<number[]>([]);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const clearTimers = () => {
    timers.current.forEach((t) => {
      window.clearTimeout(t);
      window.clearInterval(t);
    });
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const defaultPhrase = "Price this one at " + fmtAmount(sg ? sg.amount : 145) + " and move to the next";
  const samples = [defaultPhrase, "Make it one fifty", "Price this one at one forty or one fifty", "Same as last time", "Skip this one, come back to it"];

  function resetVoice() {
    clearTimers();
    setPhase("idle");
    setCmd(null);
    setWords([]);
    setShown(0);
  }

  function startVoice(phrase?: string) {
    if (!sel) {
      toast("No job selected", "Pick a job in the queue first. Nothing was saved.");
      return;
    }
    clearTimers();
    const text = phrase || defaultPhrase;
    const ws = text.split(/\s+/);
    const jobId = sel.id;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setCmd(null);
    setWords(ws);
    setShown(0);
    setPhase("listening");
    const finish = () => {
      timers.current.push(
        window.setTimeout(() => {
          setCmd({ jobId, text, parsed: parsePrice(text) });
          setPhase("ready");
        }, reduce ? 0 : 300),
      );
    };
    timers.current.push(
      window.setTimeout(() => {
        setPhase("hearing");
        if (reduce) {
          setShown(ws.length);
          finish();
          return;
        }
        let n = 0;
        const iv = window.setInterval(() => {
          n += 1;
          setShown(n);
          if (n >= ws.length) {
            window.clearInterval(iv);
            finish();
          }
        }, 150);
        timers.current.push(iv);
      }, reduce ? 0 : 950),
    );
  }

  // The confirm button takes focus when a clear command is ready, so Enter lands on it.
  useEffect(() => {
    if (phase === "ready" && cmd && !cmd.parsed.reason) confirmRef.current?.focus({ preventScroll: true });
  }, [phase, cmd]);

  /* ── typed fallback ────────────────────────────────────────────────── */
  const [typed, setTyped] = useState("");
  const [typedTried, setTypedTried] = useState(false);
  const typedParsed = useMemo(() => parsePrice(typed), [typed]);

  // Moving to another job drops anything half-said or half-typed for the last one.
  const selId = sel?.id;
  useEffect(() => {
    resetVoice();
    setTyped("");
    setTypedTried(false);
  }, [selId]);

  // Keep the selected row in view inside the list.
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = listRef.current;
    const el = box?.querySelector<HTMLElement>('[data-id="' + selId + '"]');
    if (!box || !el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < box.scrollTop + 4) box.scrollTo({ top: Math.max(0, top - 8), behavior: "smooth" });
    else if (bottom > box.scrollTop + box.clientHeight - 4) box.scrollTo({ top: bottom - box.clientHeight + 8, behavior: "smooth" });
  }, [selId]);

  /* ── undo ──────────────────────────────────────────────────────────── */
  const [undo, setUndo] = useState<UndoItem | null>(null);
  useEffect(() => {
    if (!undo) return;
    const t = window.setTimeout(() => setUndo(null), UNDO_MS);
    return () => window.clearTimeout(t);
  }, [undo]);

  /* ── actions ───────────────────────────────────────────────────────── */
  function save(jobId: string | undefined, amount: number, method: PriceMethod): boolean {
    const job = jobId ? getOps().jobs.find((j) => j.id === jobId) : undefined;
    if (!job || job.price) {
      toast("Not saved", "No job selected.");
      return false;
    }
    if (!(amount > 0) || !isFinite(amount)) {
      toast("Not saved", "A price has to be one clear amount above zero.");
      return false;
    }
    const idx = list.findIndex((j) => j.id === jobId);
    const next = list[idx + 1] || (idx > 0 ? list[idx - 1] : undefined);
    if (!priceJob(job.id, amount, method)) {
      toast("Not saved", "Pulse could not read one clear amount.");
      return false;
    }
    setSkipped((prev) => prev.filter((x) => x !== job.id));
    setUi({ pricingJob: next && next.id !== job.id ? next.id : null });
    setUndo({ jobId: job.id, ref: job.ref, amount, key: Date.now() });
    blurButton();
    const c = custOf(getOps(), job.customerId);
    toast(
      "Saved " + fmtAmount(amount) + " on " + job.ref + ". Eureka updated (simulated)",
      (c ? c.short + ", " : "") + (method === "voice" ? "by voice, confirmed by you" : method === "suggested" ? "suggestion accepted" : method === "typed" ? "typed in" : "agreed rate"),
    );
    return true;
  }

  function doUndo() {
    if (!undo) return;
    const job = getOps().jobs.find((j) => j.id === undo.jobId);
    if (!job?.price) {
      setUndo(null);
      return;
    }
    unpriceJob(undo.jobId);
    logEvent({
      sys: "eureka", actor: OWNER_NAME, kind: "person", division: "finance", simulated: true,
      text: "Price of " + fmtAmount(undo.amount) + " on " + undo.ref + " undone. Back in the pricing queue. Eureka update simulated",
      ref: { page: "Pricing", id: undo.jobId, label: undo.ref },
    });
    setUi({ pricingJob: undo.jobId });
    toast("Price removed from " + undo.ref, "Back in the queue. Eureka update reversed (simulated)");
    setUndo(null);
  }

  function goNext() {
    if (!sel) return;
    const idx = list.findIndex((j) => j.id === sel.id);
    const next = list[idx + 1];
    if (!next) {
      toast("End of the queue", list.length > 1 ? "That was the last job. Pick any row to go back." : "This is the only job left.");
      return;
    }
    setUi({ pricingJob: next.id });
  }

  function skipJob() {
    if (!sel) return;
    if (list.length < 2) {
      toast("Nothing to skip to", "This is the only job left in the queue.");
      return;
    }
    const idx = list.findIndex((j) => j.id === sel.id);
    const next = list[idx + 1] || list.find((j) => j.id !== sel.id);
    setSkipped((prev) => [...prev.filter((x) => x !== sel.id), sel.id]);
    if (next) setUi({ pricingJob: next.id });
    toast("Skipped " + sel.ref, "Moved to the end of tonight's queue. Nothing saved.");
  }

  function confirmCmd() {
    if (!cmd || phase !== "ready") return;
    const p = cmd.parsed;
    if (p.reason) {
      toast("Not saved: " + p.reason, p.detail || undefined);
      return;
    }
    if (p.amount != null) {
      if (cmd.jobId !== sel?.id) {
        toast("Not saved", "The job changed while you were speaking. Say it again.");
        resetVoice();
        return;
      }
      save(cmd.jobId, p.amount, "voice");
      return;
    }
    resetVoice();
    if (p.skip) skipJob();
    else if (p.next) goNext();
  }

  function typedEnter() {
    const p = typedParsed;
    setTypedTried(true);
    if (!typed.trim()) {
      if (cmd && !cmd.parsed.reason) confirmCmd();
      return;
    }
    if (p.reason) return; // the hint under the field says why, in red
    if (p.amount != null) {
      if (save(sel?.id, p.amount, "typed")) setTyped("");
      return;
    }
    setTyped("");
    if (p.skip) skipJob();
    else if (p.next) goNext();
  }

  /* ── keyboard ──────────────────────────────────────────────────────── */
  const keys = useRef({ confirm: confirmCmd, next: goNext, skip: skipJob, voice: () => startVoice(), cancel: resetVoice, live: false });
  keys.current = { confirm: confirmCmd, next: goNext, skip: skipJob, voice: () => startVoice(), cancel: resetVoice, live: phase !== "idle" };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || e.repeat) return;
      const t = e.target instanceof HTMLElement ? e.target : null;
      if (t && t.closest("input, textarea, select, [contenteditable='true'], [contenteditable='']")) return;
      if (document.querySelector(".ui-drawer, .ui-menu, .isl-port .isl-card")) return;
      const k = e.key;
      if (k === "Enter") {
        if (t && t.closest("button, a, [role='button'], [role='menuitem'], [role='checkbox'], [role='tab']")) return;
        e.preventDefault();
        keys.current.confirm();
      } else if (k === "Escape") {
        if (keys.current.live) {
          e.preventDefault();
          keys.current.cancel();
        }
      } else if (k === "n" || k === "N") {
        e.preventDefault();
        keys.current.next();
      } else if (k === "s" || k === "S") {
        e.preventDefault();
        keys.current.skip();
      } else if (k === "v" || k === "V") {
        e.preventDefault();
        keys.current.voice();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ── render ────────────────────────────────────────────────────────── */
  if (!sel || !sg) {
    return (
      <Card className="pr-empty">
        <Empty
          icon={<Ico d={P.check} size={20} sw={2} />}
          title="Nothing left to price"
          sub={
            "Every irregular delivery has a price. " +
            d.pricing.pricedToday.length + " priced today, " + euro(d.finance.approvedValueToday) + ". Regular jobs wait in Batch review."
          }
          action={
            <Btn variant="primary" onClick={() => setUi({ pricingTab: "batch" })}>
              Open batch review
            </Btn>
          }
        />
        {undo && <UndoBar undo={undo} onUndo={doUndo} />}
      </Card>
    );
  }

  return (
    <div className="pr-queue">
      <Card className="pr-list" pad={false} style={{ "--i": 0 } as CSSProperties}>
        <div className="pr-list-head">
          <div>
            <h3>Tonight's queue</h3>
            <p>
              <b key={"q" + queue.length} className="pr-tick">
                {queue.length}
              </b>{" "}
              left ·{" "}
              <b key={"p" + pricedTonight.length} className="pr-tick">
                {pricedTonight.length}
              </b>{" "}
              priced
            </p>
          </div>
          <span className="pr-progress" aria-label={Math.round(progress * 100) + "% of tonight's irregular jobs priced"}>
            <i style={{ transform: "scaleX(" + progress + ")" }} />
          </span>
        </div>
        <div className="pr-list-scroll" ref={listRef} role="listbox" aria-label="Jobs to price">
          {list.map((j, i) => {
            const c = custOf(s, j.customerId);
            const age = -dayDiff(j.date);
            const on = j.id === sel.id;
            return (
              <button
                key={j.id}
                type="button"
                role="option"
                aria-selected={on}
                data-id={j.id}
                className={"pr-row" + (on ? " is-on" : "")}
                style={{ "--i": Math.min(i, 14) } as CSSProperties}
                onClick={() => setUi({ pricingJob: j.id })}
              >
                <span className="pr-row-main">
                  <b>{c?.short}</b>
                  <span>
                    {j.ref} · {j.delivery.town}
                  </span>
                  <small>{loadShort(j)}</small>
                </span>
                <span className="pr-row-side">
                  <span className="pr-row-amt">{fmtAmount(suggest(j, s).amount)}</span>
                  {skipped.includes(j.id) ? (
                    <Chip>Skipped</Chip>
                  ) : age >= 2 ? (
                    <Chip tone="warn">{age} days</Chip>
                  ) : (
                    <small>{age === 0 && j.deliveredAt ? fmtTime(j.deliveredAt) : fmtDay(j.date)}</small>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <p className="pr-list-foot">Today's latest delivery first, then oldest first. Suggestions are illustrative.</p>
      </Card>

      <div className="pr-centre">
        <JobPanel job={sel} customer={customer} s={s} />
      </div>

      <div className="pr-side">
        {undo && <UndoBar undo={undo} onUndo={doUndo} />}
        <PricePanel
          s={s}
          job={sel}
          customer={customer}
          sg={sg}
          phase={phase}
          words={words}
          shown={shown}
          cmd={cmd}
          samples={samples}
          confirmRef={confirmRef}
          onVoice={startVoice}
          onCancelVoice={resetVoice}
          onConfirm={confirmCmd}
          onAccept={(amount, method) => save(sel.id, amount, method)}
          typed={typed}
          typedParsed={typedParsed}
          typedTried={typedTried}
          onTyped={(v) => {
            setTyped(v);
            setTypedTried(false);
          }}
          onTypedEnter={typedEnter}
          onTypedClear={() => {
            setTyped("");
            setTypedTried(false);
          }}
        />
      </div>
    </div>
  );
}

function UndoBar({ undo, onUndo }: { undo: UndoItem; onUndo: () => void }) {
  return (
    <div key={undo.key} className="pr-undo" role="status" style={{ "--undo-ms": UNDO_MS + "ms" } as CSSProperties}>
      <Ico d={P.check} size={14} sw={2.2} />
      <span>
        Saved <b>{fmtAmount(undo.amount)}</b> on {undo.ref}
      </span>
      <button type="button" onClick={onUndo}>
        <Ico d={P.undo} size={14} />
        Undo
      </button>
      <i className="pr-undo-timer" aria-hidden="true" />
    </div>
  );
}
