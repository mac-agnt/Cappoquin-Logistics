/* Pricing, the second hero module: Thomas's evening queue of irregular deliveries (agreed rate,
   accept the illustrative suggestion, or say the price), and batch approval of regular jobs at the
   rates customers already agreed. Every figure comes from derive(), so Finance and Home agree.
   Nothing is written to Eureka: every save says so. */

import { Kbd, PageHead, Tabs } from "../../../components/ui";
import { derive } from "../../../ops/derive";
import { setUi, useOps } from "../../../ops/store";
import { euro } from "../../../ops/time";
import type { OpsUi } from "../../../ops/types";
import { JobDrawer, Toaster } from "./kit";
import { BatchReview } from "./pricing/Batch";
import { PricingQueue } from "./pricing/Queue";
import "../../../styles/ops-pricing.css";

export default function Pricing() {
  const s = useOps();
  const d = derive(s);
  const tab = s.ui.pricingTab;
  const q = d.pricing.queue.length;
  const priced = d.pricing.pricedToday.length;
  const old = d.finance.unpricedOld.length;

  return (
    <div className="ui-page is-wide pr-page">
      <PageHead
        title="Pricing"
        sub={
          <>
            <b key={"q" + q} className="pr-tick">
              {q}
            </b>{" "}
            irregular {q === 1 ? "job" : "jobs"} to price ·{" "}
            <b key={"p" + priced} className="pr-tick">
              {priced}
            </b>{" "}
            priced today,{" "}
            <b key={"v" + d.finance.approvedValueToday} className="pr-tick">
              {euro(d.finance.approvedValueToday)}
            </b>{" "}
            · {old} older than two days
          </>
        }
      >
        <Tabs
          label="Pricing views"
          value={tab}
          onPick={(id) => setUi({ pricingTab: id as OpsUi["pricingTab"] })}
          items={[
            { id: "queue", label: "Pricing queue", count: q },
            { id: "batch", label: "Batch review", count: d.pricing.batchable.length },
          ]}
        />
        {tab === "queue" && (
          <span className="pr-keys" aria-label="Keyboard shortcuts">
            <Kbd>Enter</Kbd> confirm <Kbd>N</Kbd> next <Kbd>S</Kbd> skip <Kbd>V</Kbd> voice
          </span>
        )}
      </PageHead>

      {tab === "batch" ? <BatchReview /> : <PricingQueue />}

      <JobDrawer />
      <Toaster />
    </div>
  );
}
