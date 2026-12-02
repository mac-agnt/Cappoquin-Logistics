/* Small parts the Finance tabs share: the job cell, the customer filter, "show all", the price
   method wording and the one Sage posting helper. Every figure is a sum of job records. */

import { useState, type CSSProperties, type ReactNode } from "react";
import { Btn, Menu } from "../../../../components/ui";
import { getOps, openOps, postToSage } from "../../../../ops/store";
import { derive } from "../../../../ops/derive";
import { dayDiff, euro, fmtDay, fmtTime, num } from "../../../../ops/time";
import type { Job, OpsState, Pod, PriceMethod } from "../../../../ops/types";
import { JobLink, toast } from "../kit";
import { podTabOf } from "../customers/model";

export const plural = (k: number, one: string, many = one + "s") => num(k) + " " + (k === 1 ? one : many);
export const cols = (c: string) => ({ "--cols": c }) as CSSProperties;
export const rowI = (i: number) => ({ "--i": Math.min(i, 10) }) as CSSProperties;
export const sum = (list: Job[]) => list.reduce((t, j) => t + (j.price?.amount || 0), 0);

export const custShort = (s: OpsState, id: string) => s.customers.find((c) => c.id === id)?.short || id;

export function JobCell({ s, job }: { s: OpsState; job: Job }) {
  return (
    <div className="ui-td fi-two">
      <JobLink job={job} />
      <small>{custShort(s, job.customerId)}</small>
    </div>
  );
}

export function Delivered({ job, ago }: { job: Job; ago?: boolean }) {
  const days = -dayDiff(job.date);
  return (
    <div className="ui-td fi-two">
      <span>
        {fmtDay(job.date)}
        {job.deliveredAt ? " " + fmtTime(job.deliveredAt) : ""}
      </span>
      <small>{ago ? (days <= 0 ? "Today" : plural(days, "day") + " ago") : job.delivery.town}</small>
    </div>
  );
}

export const METHOD: Record<PriceMethod, string> = {
  rate: "Agreed rate",
  template: "Template",
  suggested: "Suggestion approved",
  voice: "By voice, confirmed",
  typed: "Typed",
  batch: "Batch approval",
};

/** The one action on a job whose POD is not attached yet. */
export function podAction(pod: Pod | undefined): { label: string; run: () => void } {
  const stage = pod?.stage || "awaiting";
  const label = stage === "scanned" ? "Check POD" : stage === "exception" ? "Resolve POD" : "Chase POD";
  return { label, run: () => openOps("POD", { podId: pod?.id || null, podTab: podTabOf(stage), podQuery: "" }) };
}

export const POD_LINE: Record<string, string> = {
  awaiting: "Signed docket not back",
  scanned: "Scanned, waiting for a check",
  exception: "POD exception",
  attached: "POD attached",
};

/** "Show all" under a long table. */
export function useMore(limit: number) {
  const [all, setAll] = useState(false);
  return {
    cut: <T,>(list: T[]) => (all ? list : list.slice(0, limit)),
    more: (total: number) =>
      total > limit ? (
        <button type="button" className="fi-more" onClick={() => setAll((a) => !a)}>
          {all ? "Show fewer" : "Show all " + num(total)}
        </button>
      ) : null,
  };
}

/** A "Customer: All" filter over a list of jobs. */
export function CustomerFilter({ s, jobs, value, onPick }: { s: OpsState; jobs: Job[]; value: string; onPick: (id: string) => void }) {
  const counts = new Map<string, number>();
  for (const j of jobs) counts.set(j.customerId, (counts.get(j.customerId) || 0) + 1);
  const ids = [...counts.keys()].sort((a, b) => custShort(s, a).localeCompare(custShort(s, b)));
  return (
    <Menu
      label="Filter by customer"
      align="end"
      trigger={(open, toggle) => (
        <Btn size="sm" on={open || value !== "all"} onClick={toggle} aria-haspopup="menu" aria-expanded={open}>
          Customer: {value === "all" ? "All" : custShort(s, value)}
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </Btn>
      )}
      items={[
        { label: "All customers (" + num(jobs.length) + ")", onSelect: () => onPick("all") },
        "divider",
        ...ids.map((id) => ({ label: custShort(s, id) + " (" + num(counts.get(id) || 0) + ")", onSelect: () => onPick(id) })),
      ]}
    />
  );
}

/** Post priced jobs with their POD to Sage (simulated). Only jobs that are ready go. */
export function post(ids: string[]): number {
  const ready = new Set(derive(getOps()).finance.readyToInvoice.map((j) => j.id));
  const go = ids.filter((id) => ready.has(id));
  if (!go.length) return 0;
  postToSage(go);
  const b = getOps().sageBatches[0];
  toast(plural(go.length, "job") + " posted to Sage as " + b.id + " (simulated)", euro(b.value) + " of approved prices. No real posting was made.");
  return go.length;
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="fi-lead">{children}</p>;
}
