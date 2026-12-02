/* Reads a spoken or typed pricing command: "Price this one at €145 and move to the next",
   "one forty five", "145 next", "skip this one". Used by both the simulated voice capture and the
   typed fallback, so they agree. It never guesses: two figures, no figure or a figure it cannot
   read come back with a reason and no amount, and the page refuses to save. */

export interface ParsedPrice {
  /** One clear amount in euro, or null. Only set when `reason` is null. */
  amount: number | null;
  /** Every distinct figure heard, in order. */
  heard: number[];
  /** Why this cannot be saved, or null. */
  reason: string | null;
  /** One line explaining the reason. */
  detail: string | null;
  /** "and move to the next", "next". */
  next: boolean;
  /** "skip this one", "come back to it". */
  skip: boolean;
}

const UNITS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
const ZEROS = new Set(["oh", "zero", "nought"]);
const TEENS: Record<string, number> = {
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const SCALES = new Set(["hundred", "thousand", "grand"]);

/** Words after a number that make it a measurement, not a price. */
const MEASURES = new Set([
  "pallet", "pallets", "kg", "kgs", "kilo", "kilos", "kilogram", "kilograms", "tonne", "tonnes", "ton", "tons", "mm", "cm", "m",
  "metre", "metres", "meter", "meters", "crate", "crates", "engine", "engines", "drum", "drums", "day", "days", "minute", "minutes",
  "mins", "hour", "hours", "percent", "per", "x", "copies", "copy", "stops", "stop",
]);

const isNumWord = (t: string) => t in UNITS || t in TEENS || t in TENS || SCALES.has(t) || ZEROS.has(t);
const isDigits = (t: string) => /^\d/.test(t);

/** "one hundred and forty five", "a hundred and forty", "ninety five". Null when it isn't that shape. */
function standard(words: string[]): number | null {
  let total = 0;
  let cur = 0;
  let state: "start" | "unit" | "teen" | "ten" | "hundred" = "start";
  for (const w of words) {
    if (w === "and") continue;
    if (w === "a") {
      if (state !== "start") return null;
      cur = 1;
      state = "unit";
    } else if (w in UNITS) {
      if (state !== "start" && state !== "hundred" && state !== "ten") return null;
      cur += UNITS[w];
      state = "unit";
    } else if (w in TEENS) {
      if (state !== "start" && state !== "hundred") return null;
      cur += TEENS[w];
      state = "teen";
    } else if (w in TENS) {
      if (state !== "start" && state !== "hundred") return null;
      cur += TENS[w];
      state = "ten";
    } else if (w === "hundred") {
      if (state === "ten" || state === "hundred" || cur >= 100) return null;
      cur = (cur || 1) * 100;
      state = "hundred";
    } else if (w === "thousand" || w === "grand") {
      total += (cur || 1) * 1000;
      cur = 0;
      state = "start";
    } else return null; // "oh" and friends only work the colloquial way
  }
  return total + cur;
}

/** "one forty five" = 145, "one fifty" = 150, "one oh five" = 105, "twelve fifty" = 1250. */
function colloquial(words: string[]): number | null {
  const chunks: { v: number; two: boolean }[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const nx = words[i + 1];
    if (w in TENS) {
      if (nx && nx in UNITS) {
        chunks.push({ v: TENS[w] + UNITS[nx], two: true });
        i++;
      } else chunks.push({ v: TENS[w], two: true });
    } else if (w in TEENS) chunks.push({ v: TEENS[w], two: true });
    else if (ZEROS.has(w)) {
      if (!nx || !(nx in UNITS)) return null;
      chunks.push({ v: UNITS[nx], two: true });
      i++;
    } else if (w in UNITS) chunks.push({ v: UNITS[w], two: false });
    else return null;
  }
  if (chunks.length !== 2 || !chunks[1].two) return null;
  return chunks[0].v * 100 + chunks[1].v;
}

const phraseValue = (words: string[]): number | null => {
  const ws = words.slice();
  while (ws.length && ws[ws.length - 1] === "and") ws.pop();
  if (!ws.length) return null;
  if (ws.length === 1 && ZEROS.has(ws[0])) return 0;
  return standard(ws) ?? colloquial(ws);
};

export const fmtAmount = (n: number) =>
  "€" + n.toLocaleString("en-IE", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

const listAmounts = (xs: number[]) =>
  xs.length <= 2 ? xs.map(fmtAmount).join(" and ") : xs.slice(0, -1).map(fmtAmount).join(", ") + " and " + fmtAmount(xs[xs.length - 1]);

export function parsePrice(input: string): ParsedPrice {
  const raw = input.trim();
  const out: ParsedPrice = { amount: null, heard: [], reason: null, detail: null, next: false, skip: false };
  if (!raw) return out;

  let t = " " + raw.toLowerCase() + " ";
  // Job and customer references are not prices: "HM-2207", "PJ-258104".
  t = t.replace(/\b[a-z]{1,3}-\d+\b/g, " ");
  // "this one", "the next one": the word one is not a figure there.
  t = t.replace(/\b(this|that|the|next|last|each|every|which|another|other|first|same)\s+one\b/g, "$1");
  t = t.replace(/([a-z])-([a-z])/g, "$1 $2");

  out.next = /\b(next|move on|carry on|keep going)\b/.test(t);
  out.skip = /\b(skip|come back to (it|this|that)|leave (it|this|that)( for now)?|park (it|this|that))\b/.test(t);
  const sameAsLast = /\b(same as (last|before|the last|usual)|like last time|the usual)\b/.test(t);

  const tokens = t.match(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|[a-z]+/g) || [];
  const values: number[] = [];
  let unclear: string | null = null;
  let cur: string[] = [];

  const flush = (after: string | undefined) => {
    if (!cur.length) return;
    const words = cur;
    cur = [];
    if (after && MEASURES.has(after)) return;
    // A lone "oh" is a sound, not a price.
    if (words.length === 1 && words[0] === "oh") return;
    const v = phraseValue(words);
    if (v == null) unclear = words.join(" ");
    else values.push(v);
  };

  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i];
    const nx = tokens[i + 1];
    if (isDigits(w)) {
      flush(w);
      if (nx && MEASURES.has(nx)) continue;
      const n = Number(w.replace(/,/g, ""));
      if (!isFinite(n) || /\.\d{3,}$/.test(w)) unclear = w;
      else values.push(n);
      continue;
    }
    const joins =
      isNumWord(w) ||
      (w === "a" && !!nx && SCALES.has(nx)) ||
      (w === "and" && cur.length > 0 && SCALES.has(cur[cur.length - 1]) && !!nx && isNumWord(nx));
    const loneOh = w === "oh" && !cur.length && !(nx && nx in UNITS);
    if (joins && !loneOh) cur.push(w);
    else flush(w);
  }
  flush(undefined);

  // A typed minus sign: "-145".
  if (/(^|[\s€])-\s*\d/.test(raw)) values.push(-Math.abs(values.shift() ?? 0));
  const heard = values.filter((v, i) => values.indexOf(v) === i);
  out.heard = heard;

  if (unclear) {
    out.reason = "Amount not clear";
    out.detail = "Heard \"" + unclear + "\" but could not read one figure from it. Say it again or type it.";
  } else if (heard.length > 1) {
    out.reason = (heard.length === 2 ? "Two" : heard.length === 3 ? "Three" : String(heard.length)) + " amounts heard";
    out.detail = "Heard " + listAmounts(heard) + ". Pulse saves one figure only: say or type the one you mean.";
  } else if (heard.length === 1 && out.skip) {
    out.reason = "Skip and an amount both heard";
    out.detail = "Heard " + fmtAmount(heard[0]) + " and skip. Say one or the other.";
  } else if (heard.length === 1 && !(heard[0] > 0)) {
    out.reason = "Amount must be more than zero";
    out.detail = "Heard " + fmtAmount(heard[0]) + ". A price has to be above zero.";
  } else if (heard.length === 0 && (sameAsLast || (!out.skip && !out.next))) {
    out.reason = "No amount heard";
    out.detail = sameAsLast
      ? "\"Same as last time\" is not a figure, and Pulse does not copy a past price on its own. Say or type the amount."
      : "Say or type the amount, for example 145.";
  } else if (heard.length === 1) {
    out.amount = heard[0];
  }
  return out;
}
