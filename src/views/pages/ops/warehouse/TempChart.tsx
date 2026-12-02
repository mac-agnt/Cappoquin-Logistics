/* The chilled-store readings behind a temperature exception, drawn as one line against the
   limit. The readings are illustrative fixture data from the seed, never a live probe.
   Hover (or focus) a reading to read its value. Styles in ops-warehouse.css (wh-temp). */

import { useId, useState } from "react";

const W = 520;
const H = 150;
const L = 34;
const R = 16;
const T = 16;
const B = 14;

export function TempChart({ readings, limit = 5, low = 2 }: { readings: number[]; limit?: number; low?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const clip = useId().replace(/:/g, "");
  const n = readings.length;
  if (n < 2) return null;
  const lo = Math.floor(Math.min(low, ...readings) - 0.5);
  const hi = Math.ceil(Math.max(limit + 1, ...readings) + 0.2);
  const step = (W - L - R) / (n - 1);
  const x = (i: number) => L + i * step;
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const line = readings.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join(" ");
  const area = line + " L" + x(n - 1).toFixed(1) + " " + y(lo).toFixed(1) + " L" + x(0).toFixed(1) + " " + y(lo).toFixed(1) + " Z";
  const above = readings.filter((v) => v > limit).length;
  const peak = Math.max(...readings);
  const peakI = readings.indexOf(peak);
  const ticks: number[] = [];
  for (let t = lo; t <= hi; t++) ticks.push(t);
  const fmt = (v: number) => v.toLocaleString("en-IE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <figure className="wh-temp">
      <div className="wh-temp-read" aria-live="polite">
        {hover == null ? (
          <>
            Peak <b>{fmt(peak)} °C</b>. {above} of {n} readings above the {limit} °C limit.
          </>
        ) : (
          <>
            Reading {hover + 1} of {n}: <b>{fmt(readings[hover])} °C</b>
            {readings[hover] > limit ? ", above the limit" : ", within range"}
          </>
        )}
      </div>
      <svg
        viewBox={"0 0 " + W + " " + H}
        className="wh-temp-svg"
        role="img"
        aria-label={n + " temperature readings, peak " + fmt(peak) + " °C, " + above + " above the " + limit + " °C limit"}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <clipPath id={clip}>
            <rect x={L} y={0} width={W - L - R} height={y(limit)} />
          </clipPath>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="wh-temp-grid" />
            <text x={L - 8} y={y(t) + 3.5} textAnchor="end" className="wh-temp-tick">
              {t}°
            </text>
          </g>
        ))}
        <path d={area} className="wh-temp-over" clipPath={"url(#" + clip + ")"} />
        <line x1={L} x2={W - R} y1={y(limit)} y2={y(limit)} className="wh-temp-limit" />
        <text x={W - R} y={y(limit) - 6} textAnchor="end" className="wh-temp-label">
          Limit {limit} °C
        </text>
        <path d={line} className="wh-temp-line" />
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} className="wh-temp-guide" />}
        {readings.map((v, i) =>
          v > limit || i === hover ? (
            <circle key={i} cx={x(i)} cy={y(v)} r={4} className={v > limit ? "wh-temp-dot is-over" : "wh-temp-dot"} />
          ) : null,
        )}
        {hover == null && (
          <text x={x(peakI)} y={y(peak) - 10} textAnchor="middle" className="wh-temp-label is-strong">
            {fmt(peak)} °C
          </text>
        )}
        {readings.map((_, i) => (
          <rect
            key={"h" + i}
            x={x(i) - step / 2}
            y={T}
            width={step}
            height={H - T - B}
            className="wh-temp-hit"
            onMouseEnter={() => setHover(i)}
          />
        ))}
      </svg>
      <figcaption>
        {n} readings overnight. The chilled store runs at {low} to {limit} °C. Illustrative fixture data, not a live probe.
      </figcaption>
    </figure>
  );
}
