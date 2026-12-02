/* Customers: one connected record per customer. A searchable list on the left (filtered by
   division), the selected record on the right with its account rules and everything open for
   it across transport, warehousing and document storage. The selection lives in the ops store
   (ui.customerId) so any page, Helios answer or job drawer can open a customer here. */

import { useMemo, useState, type CSSProperties } from "react";
import { Avatar, Empty, PageHead, SearchField, Seg } from "../../../components/ui";
import { setUi, useOps } from "../../../ops/store";
import { num } from "../../../ops/time";
import type { Division } from "../../../ops/types";
import { JobDrawer, Toaster } from "./kit";
import { CustomerRecord } from "./customers/CustomerRecord";
import { DIV_LABEL, hintFor, indexCustomers } from "./customers/model";
import "../../../styles/ops-customers.css";

type Filter = "all" | Division;
const DIV_ORDER: Division[] = ["transport", "warehouse", "storage"];
const fold = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function Customers() {
  const s = useOps();
  const ix = useMemo(() => indexCustomers(s), [s]);
  const [q, setQ] = useState("");
  const [div, setDiv] = useState<Filter>("all");

  const customers = s.customers;
  const selectedId = s.ui.customerId && customers.some((c) => c.id === s.ui.customerId) ? s.ui.customerId : "knockmeal";
  const selected = customers.find((c) => c.id === selectedId) || customers[0];

  const list = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    return customers
      .filter((c) => div === "all" || c.divisions.includes(div))
      .filter((c) => {
        if (!words.length) return true;
        const hay = fold([c.name, c.short, c.town, c.sector, c.accountRef, c.contact.name].join(" "));
        return words.every((w) => hay.includes(w));
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [customers, q, div]);

  const onApi = customers.filter((c) => c.api === "live").length;
  const docketRules = customers.filter((c) => c.docket.required).length;
  const storage = customers.filter((c) => c.divisions.includes("storage")).length;
  const count = (d: Division) => customers.filter((c) => c.divisions.includes(d)).length;

  return (
    <div className="ui-page is-wide cu-page">
      <PageHead
        title="Customers"
        sub={num(customers.length) + " customers, " + onApi + " on API, " + docketRules + " with docket rules, " + storage + " storage accounts"}
      >
        <Seg
          label="Division"
          value={div}
          onPick={(id) => setDiv(id as Filter)}
          items={[
            { id: "all", label: "All", count: customers.length },
            ...DIV_ORDER.map((d) => ({ id: d, label: DIV_LABEL[d], count: count(d) })),
          ]}
        />
        <div className="cu-search">
          <SearchField value={q} onChange={setQ} placeholder="Search customers, towns, Sage refs" />
        </div>
      </PageHead>

      <div className="cu-layout">
        <aside className="cu-list ui-card is-flush" aria-label="Customer list">
          <div className="cu-list-head">
            <b>{list.length === customers.length ? "All customers" : num(list.length) + " of " + num(customers.length)}</b>
            <span>What is open</span>
          </div>
          {list.length ? (
            <ul>
              {list.map((c, i) => {
                const on = c.id === selected.id;
                return (
                  <li key={c.id} style={{ "--i": Math.min(i, 12) } as CSSProperties}>
                    <button type="button" className={"cu-row" + (on ? " is-on" : "")} aria-current={on ? "true" : undefined} onClick={() => setUi({ customerId: c.id })}>
                      <Avatar name={c.short} size={30} />
                      <span className="cu-row-text">
                        <b>{c.name}</b>
                        <small>
                          {c.town}
                          {", "}
                          {DIV_ORDER.filter((d) => c.divisions.includes(d))
                            .map((d) => DIV_LABEL[d])
                            .join(", ")}
                        </small>
                        <em>{hintFor(c, ix.get(c.id))}</em>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title="No customers match" sub="Try a name, a town or a Sage account reference." />
          )}
        </aside>

        <section className="cu-main" aria-label="Customer record">
          {selected && ix.get(selected.id) ? <CustomerRecord key={selected.id} s={s} c={selected} x={ix.get(selected.id)!} /> : null}
        </section>
      </div>

      <JobDrawer />
      <Toaster />
    </div>
  );
}
