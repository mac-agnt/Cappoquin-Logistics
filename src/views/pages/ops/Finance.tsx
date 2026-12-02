/* Finance: billing readiness only. Sage stays the accounts system; this page shows which job
   records are ready to bill, what is holding the rest, what risks never being billed, and what
   has been posted (simulated). No revenue, profit or savings: every figure is a sum of approved
   prices on specific jobs, and the only estimate is labelled as one. Totals come from derive(),
   so they agree with Pricing and POD. */

import { PageHead, Tabs } from "../../../components/ui";
import { setUi, useOps } from "../../../ops/store";
import { derive } from "../../../ops/derive";
import { euro, num } from "../../../ops/time";
import type { OpsUi } from "../../../ops/types";
import { JobDrawer, Toaster } from "./kit";
import { Readiness } from "./finance/Readiness";
import { Leakage, leakage } from "./finance/Leakage";
import { Sage } from "./finance/Sage";
import { plural } from "./finance/shared";
import "../../../styles/ops-finance.css";

export default function Finance() {
  const s = useOps();
  const d = derive(s);
  const f = d.finance;
  const tab = s.ui.financeTab;
  const leak = leakage(s);

  return (
    <div className="ui-page fi-page">
      <PageHead
        title="Finance"
        sub={
          plural(f.readyToInvoice.length, "job") + " ready to invoice, " + euro(f.readyValue) + " approved. " +
          plural(f.podBlocking.length, "job") + " blocked by a missing POD. " +
          plural(d.pricing.unpriced.length, "job") + " awaiting a price."
        }
      >
        <Tabs
          label="Finance views"
          value={tab}
          onPick={(id) => setUi({ financeTab: id as OpsUi["financeTab"] })}
          items={[
            { id: "readiness", label: "Billing readiness", count: num(f.readyToInvoice.length) },
            { id: "leakage", label: "Leakage", count: num(leak.unique) },
            { id: "sage", label: "Sage reconciliation", count: s.sageBatches.length ? num(s.sageBatches.length) : "" },
          ]}
        />
      </PageHead>

      <div className="fi-body" key={tab}>
        {tab === "readiness" && <Readiness s={s} />}
        {tab === "leakage" && <Leakage s={s} />}
        {tab === "sage" && <Sage s={s} />}
      </div>

      <JobDrawer />
      <Toaster />
    </div>
  );
}
