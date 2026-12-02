/* Proof of delivery: paper to digital. Signed dockets come back with the drivers (Awaiting), are
   scanned and read by the POD Agent (Received), checked against the job by a person, then attached
   (Completed archive) or flagged (Exceptions). Search finds any POD by customer reference, date,
   destination, job, Eureka number or recipient, whatever its stage. Everything is simulated:
   nothing is uploaded, sent or written to Eureka. Styles in src/styles/ops-pod.css (prefix pd-). */

import { useEffect, useState } from "react";
import { PageHead, SearchField, Tabs } from "../../../components/ui";
import { useOps, setUi } from "../../../ops/store";
import { derive } from "../../../ops/derive";
import { num } from "../../../ops/time";
import type { OpsUi } from "../../../ops/types";
import { JobDrawer, SimNote, Toaster } from "./kit";
import { AwaitingView } from "./pod/Awaiting";
import { ReceivedView, ExceptionsView } from "./pod/Review";
import { ArchiveView, PodDrawer, SearchResults } from "./pod/Archive";
import { selectException, selectReceived, tabFor, useScanPicker } from "./pod/parts";
import "../../../styles/ops-pod.css";

type PodTab = OpsUi["podTab"];

export default function PodPage() {
  const s = useOps();
  const d = derive(s);
  const tab = s.ui.podTab;
  const q = s.ui.podQuery;
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const picker = useScanPicker();

  // A POD asked for by id (Helios, the job drawer, a search result): open it where it lives.
  const want = s.ui.podId;
  useEffect(() => {
    if (!want) return;
    const p = s.pods.find((x) => x.id === want);
    if (!p) return setUi({ podId: null });
    if (p.stage === "attached") {
      setDrawerId(p.id);
      setUi({ podId: null });
      return;
    }
    if (p.stage === "scanned") selectReceived(p.id);
    else if (p.stage === "exception") selectException(p.id);
    else setFocus(p.id);
    setUi({ podTab: tabFor(p.stage), podQuery: "", podId: null });
  }, [want]);

  const open = (id: string) => setUi({ podId: id });
  const pickTab = (id: string) => setUi({ podTab: id as PodTab, podQuery: "" });

  const aw = d.pod.awaiting.length;
  const old = d.pod.awaitingOld.length;
  const meta =
    num(aw) + " awaiting return" + (old ? " (" + num(old) + " from before today)" : "") + ", " +
    num(d.pod.received.length) + " received for review, " +
    num(d.pod.exceptions.length) + (d.pod.exceptions.length === 1 ? " exception" : " exceptions") + ", " +
    num(d.pod.archive.length) + " completed";

  return (
    <div className="ui-page pd-page">
      <PageHead title="Proof of delivery" sub={meta}>
        <div className="pd-controls">
          <Tabs
            label="POD stages"
            value={tab}
            onPick={pickTab}
            items={[
              { id: "awaiting", label: "Awaiting", count: num(aw) },
              { id: "received", label: "Received", count: num(d.pod.received.length) },
              { id: "exceptions", label: "Exceptions", count: num(d.pod.exceptions.length) },
              { id: "archive", label: "Completed archive", count: num(d.pod.archive.length) },
            ]}
          />
          <SearchField
            value={q}
            onChange={(v) => setUi({ podQuery: v })}
            onKeyDown={(e) => {
              if (e.key === "Escape") setUi({ podQuery: "" });
            }}
            placeholder="Search ref, date, destination, job or recipient"
          />
        </div>
      </PageHead>

      {q.trim() ? (
        <SearchResults q={q} onOpen={open} />
      ) : tab === "received" ? (
        <ReceivedView />
      ) : tab === "exceptions" ? (
        <ExceptionsView />
      ) : tab === "archive" ? (
        <ArchiveView onOpen={open} />
      ) : (
        <AwaitingView focus={focus} pick={picker.pick} />
      )}

      <SimNote>
        Signatures on this page are demo signatures. The physical signed docket the driver brings back is the record of delivery: Pulse keeps a
        scan of it and never creates a delivery confirmation.
      </SimNote>

      {picker.input}
      {drawerId && <PodDrawer id={drawerId} onClose={() => setDrawerId(null)} />}
      <JobDrawer />
      <Toaster />
    </div>
  );
}
