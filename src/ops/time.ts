/* Time helpers for the Cappoquin demo. Every date in the seed is relative to the moment the
   app opens, so the demo always reads as this morning: "tomorrow" is always tomorrow. */

const MIN = 60_000;
const DAY = 86_400_000;

/** The moment the app opened. Fixed for the session so derived figures never drift. */
export const NOW = Date.now();

const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
export const TODAY0 = startOfDay(NOW);

const pad = (n: number) => String(n).padStart(2, "0");

/** yyyy-mm-dd for today plus `offset` days. */
export function day(offset = 0): string {
  const d = new Date(TODAY0 + offset * DAY + 12 * 3600_000);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

/** ISO timestamp `min` minutes before now. */
export const ago = (min: number) => new Date(NOW - min * MIN).toISOString();

/** ISO timestamp on day `offset` at "HH:MM". */
export function at(offset: number, hhmm: string): string {
  // Calendar arithmetic, so a time months back stays on the clock it was set for across a clock change.
  const [h, m] = hhmm.split(":").map(Number);
  const t = new Date(TODAY0);
  return new Date(t.getFullYear(), t.getMonth(), t.getDate() + offset, h, m).toISOString();
}

export const isoNow = () => new Date().toISOString();

const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Days between a yyyy-mm-dd and today (positive = future). */
export function dayDiff(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - TODAY0) / DAY);
}

/** "Today", "Tomorrow", "Yesterday" or "Thu 3 Dec". */
export function fmtDay(ymd: string): string {
  const diff = dayDiff(ymd);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return WD[dt.getDay()] + " " + d + " " + MO[m - 1] + (y !== new Date(NOW).getFullYear() ? " " + y : "");
}

/** "3 Dec 2026". */
export function fmtLong(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return d + " " + MO[m - 1] + " " + y;
}

/** "Thursday 3 December". */
export function fmtWeekday(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const full = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][dt.getDay()];
  const month = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1];
  return full + " " + d + " " + month;
}

/** "14:05". */
export function fmtTime(iso: string): string {
  const d = new Date(iso);
  return pad(d.getHours()) + ":" + pad(d.getMinutes());
}

/** "Today 14:05", "Yesterday 09:12" or "3 Sep 14:05". */
export function fmtStamp(iso: string): string {
  const d = new Date(iso);
  const ymd = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const diff = dayDiff(ymd);
  const t = fmtTime(iso);
  if (diff === 0) return "Today " + t;
  if (diff === -1) return "Yesterday " + t;
  return d.getDate() + " " + MO[d.getMonth()] + (d.getFullYear() !== new Date(NOW).getFullYear() ? " " + d.getFullYear() : "") + " " + t;
}

/** "4m", "2h", "3d". */
export function fmtAgo(iso: string, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / MIN));
  if (m < 1) return "now";
  if (m < 60) return m + "m";
  const h = Math.round(m / 60);
  if (h < 24) return h + "h";
  return Math.round(h / 24) + "d";
}

/** yyyy-mm-dd of an ISO timestamp, in local time. */
export function ymdOf(iso: string): string {
  const d = new Date(iso);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

export const euro = (n: number, dp = 0) =>
  "€" + n.toLocaleString("en-IE", { minimumFractionDigits: dp, maximumFractionDigits: dp });

export const kg = (n: number) => n.toLocaleString("en-IE") + " kg";

export const num = (n: number) => n.toLocaleString("en-IE");
