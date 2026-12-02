/* Warehousing › Exceptions: the list on the left, the selected exception on the right.
   ui.whFocus (an exception id) picks the one to open on arrival. Each exception can be assigned
   to someone in the warehouse team and resolved with a note; both write Activity through the
   store. Nothing here changes stock in Navitas or Total Recall. */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Btn, Card, Chip, Empty, Menu } from "../../../../components/ui";
import { assignWhException, resolveWhException, setUi } from "../../../../ops/store";
import { fmtAgo, fmtStamp } from "../../../../ops/time";
import type { OpsState, WhException } from "../../../../ops/types";
import { SimNote, SysTag, toast } from "../kit";
import { TempChart } from "./TempChart";
import { Caret, EX_KIND, ExStateChip, SEVERITY, cls, custShort, sortExceptions, warehouseStaff } from "./common";

const PLACEHOLDER: Record<WhException["kind"], string> = {
  temperature: "What was checked, for example product core temperatures and the probe, and what was decided",
  short: "What the count found and what was agreed with the customer",
  damage: "What the customer decided about the pallet",
  expiry: "Who was told and what happens to the batch",
  location: "Where the recount found the pallet",
};

export function WhExceptions({ s }: { s: OpsState }) {
  const list = sortExceptions(s.whExceptions);
  const focus = s.ui.whFocus;
  const focused = focus && list.some((x) => x.id === focus) ? focus : null;
  const [sel, setSel] = useState<string | null>(focused || list.find((x) => x.state !== "resolved")?.id || list[0]?.id || null);
  useEffect(() => {
    if (focused) setSel(focused);
  }, [focused]);
  const pane = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focused) pane.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [focused]);
  const x = list.find((e) => e.id === sel);
  const open = list.filter((e) => e.state !== "resolved").length;

  return (
    <div className="wh-split">
      <Card pad={false} title="Exceptions" meta={open + " open, " + (list.length - open) + " resolved"} className="wh-exlist">
        <div className="wh-exitems" role="listbox" aria-label="Warehouse exceptions">
          {list.map((e, i) => (
            <button
              key={e.id}
              type="button"
              role="option"
              aria-selected={e.id === sel}
              className={cls("wh-ex", e.id === sel && "is-on", e.state === "resolved" && "is-done")}
              style={{ "--i": i } as CSSProperties}
              onClick={() => {
                setSel(e.id);
                setUi({ whFocus: e.id });
              }}
            >
              <span className={cls("wh-sev", "is-" + e.severity)} aria-hidden="true" />
              <span className="wh-ex-text">
                <b>{e.title}</b>
                <small>
                  {e.id} · {SEVERITY[e.severity][1]} · {EX_KIND[e.kind]} · {fmtAgo(e.raisedAt)} ago
                  {e.assignee ? " · " + e.assignee : ""}
                </small>
              </span>
              <ExStateChip x={e} />
            </button>
          ))}
        </div>
      </Card>
      <div ref={pane} className="wh-expane">
        {x ? <ExceptionDetail key={x.id} s={s} x={x} /> : <Card><Empty title="No exceptions" sub="Navitas has raised nothing that needs a person." /></Card>}
      </div>
    </div>
  );
}

function ExceptionDetail({ s, x }: { s: OpsState; x: WhException }) {
  const [note, setNote] = useState("");
  const staff = warehouseStaff(s);
  const pallet = x.palletId ? s.stock.find((p) => p.palletId === x.palletId) : undefined;
  const order = x.orderId ? s.orders.find((o) => o.id === x.orderId) : undefined;
  const sysName = x.system === "totalrecall" ? "Total Recall" : "Navitas";
  const assign = (name: string) => {
    assignWhException(x.id, name, x.note);
    toast(x.id + " assigned to " + name, "Logged in Activity. " + sysName + " is not changed.");
  };
  const resolve = () => {
    const text = note.trim();
    if (!text) return;
    resolveWhException(x.id, text);
    setNote("");
    toast(x.id + " resolved", "Your note is saved on the exception and in Activity. Stock in " + sysName + " is not changed.");
  };
  return (
    <Card
      className="wh-exd"
      title={x.title}
      meta={x.id + " · raised " + fmtStamp(x.raisedAt).replace(/^(Today|Yesterday)/, (m) => m.toLowerCase())}
      actions={<SysTag sys={x.system} />}
    >
      <div className="wh-dw-chips">
        <Chip tone={SEVERITY[x.severity][0]}>{SEVERITY[x.severity][1]} severity</Chip>
        <Chip>{EX_KIND[x.kind]}</Chip>
        <ExStateChip x={x} />
      </div>
      <p className="wh-exd-detail">{x.detail}</p>
      {x.readings && x.readings.length > 1 && <TempChart readings={x.readings} />}
      {(pallet || order) && (
        <div className="wh-exd-links">
          {pallet && (
            <button type="button" className="wh-linkrow" onClick={() => setUi({ whFocus: pallet.palletId })}>
              <span className="wh-mono">{pallet.palletId}</span>
              <span className="wh-ell">
                {pallet.desc} · {custShort(s, pallet.customerId)} · {pallet.location}
              </span>
              <span className="wh-linkrow-go">Open pallet</span>
            </button>
          )}
          {order && (
            <button type="button" className="wh-linkrow" onClick={() => setUi({ whFocus: order.id })}>
              <span className="wh-mono">{order.id}</span>
              <span className="wh-ell">
                {order.ref} · {custShort(s, order.customerId)} · {order.pallets} pallets expected, {order.palletIds.length} booked in
              </span>
              <span className="wh-linkrow-go">Open order</span>
            </button>
          )}
        </div>
      )}

      <div className="wh-exd-who">
        <div>
          <small>Assigned to</small>
          <b>{x.assignee || "Nobody yet"}</b>
        </div>
        {x.state !== "resolved" && (
          <Menu
            label="Assign to"
            align="end"
            items={staff.map((p) => ({ label: p.name + ", " + p.role.toLowerCase(), onSelect: () => assign(p.name) }))}
            trigger={(on, toggle) => (
              <Btn size="sm" variant={x.assignee ? "secondary" : "primary"} on={on} onClick={toggle}>
                {x.assignee ? "Reassign" : "Assign"} <Caret />
              </Btn>
            )}
          />
        )}
      </div>

      {x.state === "resolved" ? (
        <div className="wh-exd-done">
          <b>Resolved</b>
          <p>{x.note}</p>
        </div>
      ) : (
        <div className="wh-exd-resolve">
          <label htmlFor={"wh-note-" + x.id}>Resolve with a note</label>
          <textarea
            id={"wh-note-" + x.id}
            rows={3}
            value={note}
            placeholder={PLACEHOLDER[x.kind]}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) resolve();
            }}
          />
          <div className="wh-exd-actions">
            <SimNote>The note goes on the exception and into Activity. Stock in {sysName} is not changed from here.</SimNote>
            <Btn size="sm" variant="primary" disabled={!note.trim()} onClick={resolve}>
              Resolve
            </Btn>
          </div>
        </div>
      )}
    </Card>
  );
}
