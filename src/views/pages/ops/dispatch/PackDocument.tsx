/* The dispatch pack as paper: the run's manifest, then every docket copy the run needs.
   Drawn the same way on screen (route drawer) and for the browser print dialog. Marked DEMO. */

import { DocketPaper, PrintChip, custOf, placeLines } from "../kit";
import type { RouteLoad } from "../../../../ops/derive";
import { fmtWeekday, kg, num } from "../../../../ops/time";
import type { OpsState } from "../../../../ops/types";
import { copiesOf, plural } from "./parts";

export function PackDocument({ l, s }: { l: RouteLoad; s: OpsState }) {
  const r = l.route;
  const dockets = l.jobs.filter((j) => j.docs.required);
  const pages = dockets.filter((j) => j.docs.original && j.docs.customerCopy).reduce((t, j) => t + copiesOf(j), 0);
  const stopOf = (id: string) => l.jobs.findIndex((j) => j.id === id) + 1;
  return (
    <div className="dp-pack">
      <article className="op-paper dp-man" aria-label={"Dispatch manifest for " + r.code}>
        <span className="op-paper-demo" aria-hidden="true">
          DEMO
        </span>
        <header>
          <div>
            <b>Cappoquin Logistics</b>
            <small>Dispatch manifest</small>
          </div>
          <div className="op-paper-copy">
            {r.code}, {fmtWeekday(r.date)}
          </div>
        </header>
        <div className="dp-man-grid">
          <div>
            <small>Run</small>
            <b>
              {r.code} {r.name}
            </b>
          </div>
          <div>
            <small>Vehicle</small>
            <b>{l.vehicle ? l.vehicle.reg : "No vehicle"}</b>
            <span>{l.vehicle?.kind}</span>
          </div>
          <div>
            <small>Driver</small>
            <b>{l.driver || "Not assigned"}</b>
          </div>
          <div>
            <small>Departs</small>
            <b>{r.depart}</b>
            <span>Dungarvan depot</span>
          </div>
        </div>
        <div className="dp-man-tot">
          <span>{plural(l.jobs.length, "stop")}</span>
          <span>
            {num(l.pallets)} of {num(l.palletCap)} pallets
          </span>
          <span>
            {kg(l.kg)} of {kg(l.kgCap)}
          </span>
          <span>{plural(pages, "docket copy", "docket copies")}</span>
        </div>
        <table className="dp-man-table">
          <thead>
            <tr>
              <th>Stop</th>
              <th>Customer and ref</th>
              <th>Deliver to</th>
              <th className="is-num">Pallets</th>
              <th className="is-num">Kg</th>
              <th>Window and instructions</th>
              <th>Docket copies</th>
            </tr>
          </thead>
          <tbody>
            {l.jobs.map((j, i) => {
              const c = custOf(s, j.customerId);
              return (
                <tr key={j.id + ":" + j.ref}>
                  <td className="is-num">{i + 1}</td>
                  <td>
                    <b>{c?.short}</b>
                    <span>{j.ref}</span>
                  </td>
                  <td>
                    {placeLines(j.delivery).map((x, k) => (
                      <span key={k} className={k === 0 ? "is-name" : undefined}>
                        {x}
                      </span>
                    ))}
                  </td>
                  <td className="is-num">{j.pallets}</td>
                  <td className="is-num">{j.weightKg == null ? "Not confirmed" : num(j.weightKg)}</td>
                  <td>
                    {j.window && <span>{j.window}</span>}
                    {j.instructions && <span>{j.instructions}</span>}
                    {j.extras && <span>Also: {j.extras}</span>}
                    {!j.window && !j.instructions && !j.extras && <span className="is-muted">None</span>}
                  </td>
                  <td>
                    {!j.docs.required ? (
                      <span className="is-muted">None</span>
                    ) : !j.docs.original ? (
                      <span>Not received</span>
                    ) : (
                      <span>{j.docs.copies >= 2 ? "Customer and return" : "Customer"}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <footer>
          <div>
            <small>Loaded by</small>
            <span className="op-paper-line" />
          </div>
          <div>
            <small>Driver</small>
            <span className="op-paper-line" />
          </div>
          <div>
            <small>Time out</small>
            <span className="op-paper-line" />
          </div>
        </footer>
        <p className="dp-man-note">Pallet and weight totals are arithmetic from the vehicle spec, not a capacity check or a planned route.</p>
      </article>

      {dockets.length > 0 && (
        <h3 className="dp-pack-h">
          Docket copies
          <span>
            {plural(pages, "page")} for {plural(dockets.length, "job")}
          </span>
        </h3>
      )}
      {dockets.map((j) => {
        const c = custOf(s, j.customerId);
        return (
          <section key={j.id + ":" + j.ref} className="dp-pack-job">
            <header>
              <b>
                Stop {stopOf(j.id)}: {j.ref}
              </b>
              <span>
                {c?.short}, {j.docs.copies >= 2 ? "customer copy and return POD copy" : "customer copy"}
              </span>
              <PrintChip state={j.docs.print} />
            </header>
            {!j.docs.original ? (
              <p className="dp-pack-miss">Customer docket not received. Nothing to copy until it arrives.</p>
            ) : !j.docs.customerCopy ? (
              <p className="dp-pack-miss">Copies not prepared yet. Prepare the pack again to add them.</p>
            ) : (
              <div className="dp-pack-copies">
                <DocketPaper job={j} customer={c} copy="customer" />
                {j.docs.copies >= 2 && <DocketPaper job={j} customer={c} copy="return" />}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
