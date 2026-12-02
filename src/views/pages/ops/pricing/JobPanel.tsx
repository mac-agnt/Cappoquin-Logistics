/* The centre of the pricing queue: the delivered job Thomas is pricing. Who, what, where to,
   what was on the lorry (the extra piece called out), weight, POD state and how this customer
   is normally priced. Read-only: the price itself is set in the panel on the right. */

import type { CSSProperties } from "react";
import { Btn, Card, Chip } from "../../../../components/ui";
import { setUi } from "../../../../ops/store";
import { fmtDay, fmtStamp, kg } from "../../../../ops/time";
import type { Customer, Job, OpsState } from "../../../../ops/types";
import { Facts, PodChip, SysTag } from "../kit";
import { Ico, P } from "./icons";

export const BASIS_LABEL: Record<Customer["pricing"]["kind"], string> = {
  rate: "Agreed rate card",
  template: "Regular template",
  quote: "Priced job by job",
};

/** "2 pallets + crated outboard engine" */
export const loadShort = (j: Job) =>
  j.pallets + (j.pallets === 1 ? " pallet" : " pallets") + (j.extras ? " + " + j.extras.split(",")[0].replace(/^\d+\s*×\s*/, "") : "");

export function JobPanel({ job, customer, s }: { job: Job; customer?: Customer; s: OpsState }) {
  const route = job.routeId ? s.routes.find((r) => r.id === job.routeId) : undefined;
  const palletKg = job.weightKg != null ? job.weightKg - (job.extraKg || 0) : null;
  const agentNote = job.history.filter((h) => /pricing agent/i.test(h.by || "") || /^Pricing Agent/.test(h.text)).slice(-1)[0];
  const kind = customer?.pricing.kind || "quote";
  return (
    <Card className="pr-job" style={{ "--i": 1 } as CSSProperties}>
      <header className="pr-job-head">
        <div className="pr-job-title">
          <small>{customer?.name}</small>
          <h2>{job.ref}</h2>
          <p>
            {job.id}
            {job.eurekaId ? " · Eureka " + job.eurekaId : ""}
          </p>
        </div>
        <Btn size="sm" variant="ghost" onClick={() => setUi({ jobId: job.id })}>
          Open job
        </Btn>
      </header>

      <div className="pr-job-chips">
        <Chip tone="ok" dot>
          Delivered {job.deliveredAt ? fmtStamp(job.deliveredAt) : fmtDay(job.date)}
        </Chip>
        {job.pod !== "na" && <PodChip state={job.pod} />}
        {job.irregular ? <Chip tone="warn">Irregular load</Chip> : <Chip>Regular load</Chip>}
      </div>

      <div className="pr-route" aria-label="Collection to delivery">
        <div className="pr-stop">
          <i aria-hidden="true" />
          <div>
            <small>Collection</small>
            <b>{job.collection.name}</b>
            <span>{job.collection.town + ", Co. " + job.collection.county}</span>
          </div>
        </div>
        <div className="pr-stop is-end">
          <i aria-hidden="true" />
          <div>
            <small>Delivery</small>
            <b>{job.delivery.name}</b>
            <span>
              {job.delivery.line}, {job.delivery.town}, Co. {job.delivery.county}
            </span>
          </div>
        </div>
      </div>

      <div className="pr-load">
        <div className="pr-piece">
          <span className="pr-piece-ico">
            <Ico d={P.pallet} size={17} />
          </span>
          <div>
            <b>
              {job.pallets} {job.pallets === 1 ? "pallet" : "pallets"}
            </b>
            <span>
              {job.dims || "Dimensions not stated"}
              {palletKg != null ? " · " + kg(palletKg) : ""}
            </span>
          </div>
        </div>
        {job.extras && (
          <div className="pr-piece is-extra">
            <span className="pr-piece-ico">
              <Ico d={P.crate} size={17} />
            </span>
            <div>
              <b>Extra piece</b>
              <span>{job.extras}</span>
            </div>
          </div>
        )}
        <div className="pr-load-total">
          <small>Total weight</small>
          <b>{job.weightKg == null ? "Not confirmed" : kg(job.weightKg)}</b>
        </div>
      </div>

      <Facts
        rows={[
          ["Customer", customer?.name],
          ["Received by", job.recipient ? job.recipient + (job.deliveredAt ? ", " + fmtStamp(job.deliveredAt) : "") : "Not recorded"],
          ["Run", route ? route.code + " · " + route.name : "Not on a run"],
          ["Instructions", job.instructions || "None"],
          ["Proof of delivery", job.pod === "attached" ? "Signed POD on the job" : job.pod === "awaiting" ? "Signed docket not back yet" : job.pod === "received" ? "Scanned, waiting for a check" : job.pod === "exception" ? "Flagged on the POD page" : "Not needed"],
        ]}
      />

      <div className="pr-basis">
        <div className="pr-basis-head">
          <Ico d={P.tag} size={15} />
          <b>How {customer?.short || "this customer"} is priced</b>
          <Chip tone={kind === "quote" ? "warn" : "accent"}>{BASIS_LABEL[kind]}</Chip>
        </div>
        <p>{customer?.pricing.note}</p>
        {agentNote && (
          <p className="pr-basis-agent">
            <SysTag sys="pulse">Pricing Agent</SysTag>
            <span>{agentNote.text.replace(/^Pricing Agent:\s*/, "").replace(/^./, (c) => c.toUpperCase())}.</span>
          </p>
        )}
      </div>
    </Card>
  );
}
