/* The Operations rail group: one row per operational page, with the tabs each page carries.
   PulseLogic reads OPS_NAV for the rail and crumbs; the top bar reads OPS_TABS to switch the tab
   from the last crumb. Tabs live in the ops store's ui (uiKey), so Helios answers can deep-link. */

import type { OpsPage, OpsUi } from "./types";

export interface OpsTab { id: string; label: string }
export interface OpsNavItem {
  page: OpsPage;
  label: string;
  icon: string;
  uiKey: keyof OpsUi | null;
  tabs: OpsTab[];
}

export const OPS_GROUP_TITLE = "Operations";

export const OPS_NAV: OpsNavItem[] = [
  { page: "Transport", label: "Transport", icon: "opsTruck", uiKey: "transportTab",
    tabs: [{ id: "intake", label: "Job intake" }, { id: "all", label: "All jobs" }, { id: "review", label: "Review queue" }, { id: "exceptions", label: "Exceptions" }] },
  { page: "Dispatch", label: "Dispatch", icon: "opsRoute", uiKey: null, tabs: [] },
  { page: "Pricing", label: "Pricing", icon: "opsTag", uiKey: "pricingTab",
    tabs: [{ id: "queue", label: "Pricing queue" }, { id: "batch", label: "Batch review" }] },
  { page: "POD", label: "Proof of delivery", icon: "opsPod", uiKey: "podTab",
    tabs: [{ id: "awaiting", label: "Awaiting" }, { id: "received", label: "Received" }, { id: "exceptions", label: "Exceptions" }, { id: "archive", label: "Completed archive" }] },
  { page: "Warehousing", label: "Warehousing", icon: "opsWarehouse", uiKey: "whTab",
    tabs: [{ id: "overview", label: "Overview" }, { id: "in", label: "Goods in" }, { id: "out", label: "Goods out" }, { id: "stock", label: "Stock and fulfilment" }, { id: "exceptions", label: "Exceptions" }] },
  { page: "Storage", label: "Document storage", icon: "opsBox", uiKey: "storageTab",
    tabs: [{ id: "requests", label: "Requests" }, { id: "boxes", label: "Boxes" }, { id: "collections", label: "Collections and intake" }] },
  { page: "Customers", label: "Customers", icon: "orgs", uiKey: null, tabs: [] },
  { page: "Finance", label: "Finance", icon: "opsEuro", uiKey: "financeTab",
    tabs: [{ id: "readiness", label: "Billing readiness" }, { id: "leakage", label: "Leakage" }, { id: "sage", label: "Sage reconciliation" }] },
];

export const OPS_PAGES = OPS_NAV.map((n) => n.page) as string[];
export const isOpsPage = (p: string) => OPS_PAGES.indexOf(p) > -1;
export const opsNavFor = (p: string) => OPS_NAV.find((n) => n.page === p);
