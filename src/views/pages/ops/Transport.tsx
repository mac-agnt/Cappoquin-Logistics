/* Transport: where a customer's email becomes a booked job. Job intake reads the transport
   mailbox and the customer APIs, drafts each job with the source and confidence of every value,
   and books it on approval (Eureka simulated). All jobs, the Review queue and Exceptions read
   the same store, so every count agrees with Dispatch, Home and Helios. */

import { PageHead, Tabs } from "../../../components/ui";
import { useOps, setUi } from "../../../ops/store";
import { derive } from "../../../ops/derive";
import { OPS_NAV } from "../../../ops/nav";
import type { OpsUi } from "../../../ops/types";
import { JobDrawer, Toaster } from "./kit";
import { Intake } from "./transport/Intake";
import { AllJobs, Exceptions, ReviewQueue } from "./transport/Lists";
import { openDrafts, plural } from "./transport/parts";
import "../../../styles/ops-transport.css";

const TABS = OPS_NAV.find((n) => n.page === "Transport")!.tabs;

export default function Transport() {
  const s = useOps();
  const d = derive(s);
  const tab = s.ui.transportTab || "intake";
  const newMail = d.transport.inboxNew.length;
  const review = openDrafts(s, d.transport.drafts).length;
  const exceptions = d.transport.intakeExceptions.length + d.transport.jobExceptions.length;
  const counts: Record<OpsUi["transportTab"], number | undefined> = {
    intake: newMail || undefined,
    all: d.dayRun,
    review: review || undefined,
    exceptions: exceptions || undefined,
  };

  return (
    <div className="ui-page is-wide tr-page">
      <PageHead
        title="Transport"
        sub={
          plural(d.dayRun, "job") + " in today's run, " +
          plural(newMail, "new email") + ", " +
          plural(review, "draft") + " in review"
        }
      >
        <Tabs
          label="Transport views"
          value={tab}
          onPick={(id) => setUi({ transportTab: id as OpsUi["transportTab"] })}
          items={TABS.map((t) => {
            const n = counts[t.id as OpsUi["transportTab"]];
            return { id: t.id, label: t.label, count: n === undefined ? undefined : n.toLocaleString("en-IE") };
          })}
        />
      </PageHead>

      <div className="tr-body" key={tab}>
        {tab === "intake" && <Intake />}
        {tab === "all" && <AllJobs />}
        {tab === "review" && <ReviewQueue />}
        {tab === "exceptions" && <Exceptions />}
      </div>

      <JobDrawer />
      <Toaster />
    </div>
  );
}
