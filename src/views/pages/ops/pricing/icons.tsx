/* Stroke icons for the Pricing page. Same 24px grid and line weight as the rest of Pulse,
   which draws its icons as inline paths. */

export const P = {
  mic: "M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z M6 11a6 6 0 0 0 12 0 M12 17v3",
  check: "m5 12.5 4.2 4.2L19 7",
  next: "M5 12h14 M13 6l6 6-6 6",
  skip: "M6 6l6 6-6 6 M13 6l6 6-6 6",
  undo: "M9 14 4 9l5-5 M4 9h10.5a5.5 5.5 0 0 1 0 11H11",
  chevron: "M6 9.5l6 6 6-6",
  pallet: "M5 5.5h14v8.5H5Z M3.5 14h17 M3.5 18.5h17 M6 14v4.5 M12 14v4.5 M18 14v4.5",
  crate: "M4 8h16v11H4Z M4 8l2.5-3.5h11L20 8 M4 8l16 11 M20 8 4 19",
  phrase: "M5 6.5h14 M5 11h9 M5 15.5h6 M16.5 14.5v5 M14 17h5",
  tag: "M3.8 12.6V4.8a1 1 0 0 1 1-1h7.8l7.6 7.6a1 1 0 0 1 0 1.4l-7.8 7.8a1 1 0 0 1-1.4 0Z M8.3 8.3h.01",
  list: "M8.5 6.5h11 M8.5 12h11 M8.5 17.5h11 M4.5 6.5h.01 M4.5 12h.01 M4.5 17.5h.01",
};

export function Ico({ d, size = 16, sw = 1.8, className }: { d: string; size?: number; sw?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
