/* Small shared parts for the Transport page: icons, inbound status, the step list that plays
   an approval, the "which drafts are really open" rule, and the job built from an extraction
   so the docket preview can be drawn before a job exists. Styles in styles/ops-transport.css. */

import { useEffect, useState } from "react";
import { Chip, type Tone } from "../../../../components/ui";
import { SysTag, SYS_LABEL } from "../kit";
import { fmtAgo, fmtWeekday, dayDiff } from "../../../../ops/time";
import type { Customer, Draft, Inbound, Job, OpsState, SystemId } from "../../../../ops/types";

export const cls = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/* ── icons: inline paths on the same 24px grid as the rest of Pulse ───── */

const PATHS = {
  mail: "M4 6.5h16v11H4Z M4.6 7.2 12 13l7.4-5.8",
  api: "M8.5 7.5 4.5 12l4 4.5 M15.5 7.5l4 4.5-4 4.5 M13.4 5.5l-2.8 13",
  clip: "M15.6 7.6 9.2 14a1.9 1.9 0 0 0 2.7 2.7l7-7a3.7 3.7 0 0 0-5.3-5.3l-7 7a5.5 5.5 0 0 0 7.8 7.8l5.1-5.1",
  check: "M20 6 9 17l-5-5",
  edit: "M4.5 19.5h4l10.2-10.2a2.1 2.1 0 0 0-3-3L5.5 16.5Z M13.6 7.4l3 3",
  more: "M6 12h.01 M12 12h.01 M18 12h.01",
  alert: "M12 4.2 20.8 19.5H3.2Z M12 10v4.2 M12 17h.01",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 11v5.2 M12 7.9h.01",
  chevron: "M6 9.5l6 6 6-6",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  doc: "M7 3.5h7l4.5 4.5v11A1.5 1.5 0 0 1 17 20.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z M14 3.5V8h4.5 M8.8 12.5h6.4 M8.8 16h4.4",
  link: "M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1 1 M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1-1",
  reply: "M9.5 7 4.5 12l5 5 M5 12h9.5a5 5 0 0 1 5 5v1",
  x: "M6 6l12 12 M18 6 6 18",
} as const;
export type IconName = keyof typeof PATHS;

export function I({ d, size = 14, w = 1.8 }: { d: IconName; size?: number; w?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[d]} />
    </svg>
  );
}

/* ── inbound status: the chip each item in the inbox wears ────────────── */

export interface InboundStatus {
  label: string;
  tone: Tone;
  /** Still needs someone. */
  open: boolean;
}

export function inboundStatus(ib: Inbound): InboundStatus {
  if (ib.kind === "api") return { label: "Booked", tone: "ok", open: false };
  switch (ib.state) {
    case "new":
      if (ib.scenario === "api-docket") return { label: "Matched to API job", tone: "info", open: true };
      if (ib.scenario === "duplicate") return { label: "Possible duplicate", tone: "warn", open: true };
      if (ib.scenario === "missing-weight") return { label: "Needs info", tone: "warn", open: true };
      return { label: "New", tone: "accent", open: true };
    case "draft":
      return { label: "Draft ready", tone: "info", open: true };
    case "exception":
      return { label: "Needs info", tone: "warn", open: true };
    case "matched":
      return ib.jobId ? { label: "Docket attached", tone: "ok", open: false } : { label: "Matched to API job", tone: "info", open: true };
    case "duplicate":
      return ib.jobId ? { label: "Closed as duplicate", tone: "neutral", open: false } : { label: "Possible duplicate", tone: "warn", open: true };
    case "booked":
      return { label: "Booked", tone: "ok", open: false };
    default:
      return { label: "Rejected", tone: "neutral", open: false };
  }
}

export const StatusChip = ({ ib }: { ib: Inbound }) => {
  const st = inboundStatus(ib);
  return (
    <Chip tone={st.tone} dot>
      {st.label}
    </Chip>
  );
};

/* ── drafts that still need a person ──────────────────────────────────── */

/** Drafts in review whose email is not already settled. attachToExisting leaves its draft in
    "review", so a docket that was attached would otherwise sit in the queue for good. */
export function openDrafts(s: OpsState, drafts: Draft[]): Draft[] {
  return drafts.filter((d) => {
    const ib = s.inbound.find((i) => i.id === d.inboundId);
    if (!ib) return true;
    if (ib.state === "done" || ib.state === "booked") return false;
    if ((ib.state === "matched" || ib.state === "duplicate") && ib.jobId) return false;
    return true;
  });
}

/** Everything that stops a draft being approved: the store's blocking issues plus two guards
    the store does not raise itself (an emptied critical field, a weight that could not be read). */
export function blockersOf(d: Draft): { key: string; text: string }[] {
  const out = d.issues.filter((i) => i.blocking).map((i) => ({ key: String(i.key), text: i.text }));
  for (const f of d.fields) {
    if (!f.critical || out.some((o) => o.key === f.key)) continue;
    if (f.conf === "missing" || !f.value.trim()) out.push({ key: f.key, text: f.label + " is missing. Pulse will not guess it." });
  }
  const w = d.fields.find((f) => f.key === "weight");
  if (w && w.value.trim() && d.totalKg == null && !out.some((o) => o.key === "weight"))
    out.push({ key: "weight", text: "Weight could not be read. Enter it as 1,200 kg or 400 kg per pallet." });
  return out;
}

/* ── weight read-out ──────────────────────────────────────────────────── */

const PER_PALLET = /per pallet|each|\/pallet|a pallet/i;

/** "3 × 400 kg = 1,200 kg" when the weight was stated per pallet, else "1,200 kg". */
export function weightLine(text: string, pallets: number, totalKg: number | null): string | null {
  if (totalKg == null) return null;
  if (PER_PALLET.test(text) && pallets > 0)
    return pallets + " × " + Math.round(totalKg / pallets).toLocaleString("en-IE") + " kg = " + totalKg.toLocaleString("en-IE") + " kg";
  return totalKg.toLocaleString("en-IE") + " kg total";
}

/** The draft's date value reads "2026-12-03 · 08:00 to 12:00": show the day in words. */
export function prettyDate(value: string): string {
  const m = value.match(/^(\d{4}-\d{2}-\d{2})(.*)$/);
  if (!m) return value;
  const diff = dayDiff(m[1]);
  const lead = diff === 1 ? "Tomorrow, " : diff === 0 ? "Today, " : "";
  return lead + fmtWeekday(m[1]) + m[2];
}

/* ── a job-shaped object from the extraction, for the docket preview ──── */

export function jobFromExtraction(ib: Inbound, c: Customer | undefined): Job | null {
  const x = ib.extraction;
  if (!x) return null;
  return {
    id: "Not assigned", customerId: x.customerId, ref: x.ref, source: "email", receivedAt: ib.receivedAt,
    collection: x.collection, delivery: x.delivery, region: x.region, date: x.date, window: x.window,
    pallets: x.pallets, dims: x.dims, heightMm: x.heightMm ?? null, weightKg: x.weightKg, extras: x.extras, instructions: x.instructions,
    docs: { required: true, copies: c?.docket.copies || 1, original: true, customerCopy: false, returnCopy: false, print: "none" },
    status: "review", pod: "na", irregular: false, exceptions: [], history: [],
  };
}

/* ── steps: an action played back one line at a time ─────────────────── */

export type Step = { text: string; sys: string };

const sysOf = (x: string): SystemId => (x in SYS_LABEL ? (x as SystemId) : "pulse");

export const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Reveals `count` steps one by one. Returns how many are revealed (count = all done). */
export function useReveal(count: number, play: boolean, every = 420): number {
  const [n, setN] = useState(play && !reducedMotion() ? 0 : count);
  useEffect(() => {
    if (n >= count) return;
    const t = window.setTimeout(() => setN((x) => x + 1), every);
    return () => window.clearTimeout(t);
  }, [n, count, every]);
  return n;
}

/** Steps with index below `done` are ticked; the next one shows as in hand. */
export function Steps({ steps, done }: { steps: Step[]; done: number }) {
  return (
    <ol className="tr-steps" aria-live="polite">
      {steps.slice(0, Math.min(done + 1, steps.length)).map((st, i) => (
        <li key={i} className={cls("tr-step", i >= done && "is-now")}>
          <span className="tr-step-ic">{i < done ? <I d="check" size={12} w={2.6} /> : <i />}</span>
          <span className="tr-step-text">{st.text}</span>
          <SysTag sys={sysOf(st.sys)} />
        </li>
      ))}
    </ol>
  );
}

/** Two values side by side with a tick when they agree. */
export function Compare({ left, right, rows }: { left: string; right: string; rows: [string, string, string][] }) {
  return (
    <div className="tr-cmp" role="table" aria-label={left + " compared with " + right}>
      <div className="tr-cmp-row is-head" role="row">
        <span role="columnheader" />
        <span role="columnheader">{left}</span>
        <span role="columnheader">{right}</span>
        <span role="columnheader" />
      </div>
      {rows.map(([k, a, b]) => {
        const same = a.trim().toLowerCase() === b.trim().toLowerCase();
        return (
          <div key={k} className="tr-cmp-row" role="row">
            <span role="rowheader">{k}</span>
            <span role="cell">{a}</span>
            <span role="cell">{b}</span>
            <span role="cell" className={cls("tr-cmp-tick", same ? "is-same" : "is-diff")} aria-label={same ? "Same" : "Different"}>
              <I d={same ? "check" : "alert"} size={12} w={2.4} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

export const plural = (n: number, one: string, many = one + "s") => n.toLocaleString("en-IE") + " " + (n === 1 ? one : many);
/** "4m ago", or "just now" inside the first minute. */
export const agoText = (iso: string) => {
  const a = fmtAgo(iso);
  return a === "now" ? "just now" : a + " ago";
};
export const firstName = (name: string) => name.split(/\s+/)[0] || name;
