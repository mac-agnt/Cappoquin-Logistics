import type { ReactNode } from "react";

/* The real marks of the tools Pulse connects to, in their own colours, so a connector looks like
   the app it connects. Each is the owner's logo, used only to name that product.
   Sources: the "logos" set (gilbarbara/logos, CC0) and Simple Icons (CC0). Generated, so add a tool
   by adding an entry of the same shape: its viewBox, the tile colour its app icon sits on, and its
   drawing. Keys are the tool's name in lower case with no spaces.
   Eureka, Navitas, Total Recall and Email are neutral wordmark tiles for now: placeholders until
   the official marks are supplied. Print queue is not a product, so it gets a plain printer. */
/* `body` takes a prefix for its gradient ids, so two copies of one logo on a page never share an id. */
export type Mark = { name: string; viewBox: string; tile: string; body: (p: string) => ReactNode };


/* Placeholder wordmark until the official mark is supplied: the product's name, set plainly on a neutral tile. */
const wordmark = (lines: string[]) => () => (
  <>
    {lines.map((t, i) => (
      <text key={t} x="32" y={lines.length === 1 ? 37.5 : 29 + i * 15} textAnchor="middle" fontSize={lines.length === 1 ? 15 : 14} fontWeight={700} letterSpacing="-0.3" fill="#1f2630">{t}</text>
    ))}
  </>
);

export const MARKS: Record<string, Mark> = {
  /* Placeholder until the official Eureka mark is supplied. */
  eureka: { name: "Eureka", viewBox: "0 0 64 64", tile: "#eef1f4", body: wordmark(["Eureka"]) },
  /* Placeholder until the official Navitas mark is supplied. */
  navitas: { name: "Navitas", viewBox: "0 0 64 64", tile: "#eef1f4", body: wordmark(["Navitas"]) },
  /* Placeholder until the official Total Recall mark is supplied. */
  totalrecall: { name: "Total Recall", viewBox: "0 0 64 64", tile: "#eef1f4", body: wordmark(["Total", "Recall"]) },
  /* The transport and records inboxes. Which mail system they run on is not stated, so no product mark. */
  email: { name: "Email", viewBox: "0 0 64 64", tile: "#eef1f4", body: wordmark(["Email"]) },
  /* Not a product: the transport office printer the run packs go to. */
  printqueue: {
    name: "Print queue",
    viewBox: "0 0 24 24",
    tile: "#eef1f4",
    body: () => (
      <g fill="none" stroke="#1f2630" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 9V3.5h10V9" />
        <path d="M7 17.5H5a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2h-2" />
        <path d="M7 14h10v6.5H7z" />
      </g>
    ),
  },
  sage: {
    name: "Sage",
    viewBox: "0 0 24 24",
    tile: "#000",
    body: () => (
      <>
        <path d="M2.702 5.316C1.167 5.316 0 6.48 0 7.972c0 1.635 1.167 2.267 2.46 2.655 1.224.387 1.804.818 1.804 1.666 0 .86-.64 1.465-1.477 1.465-.84 0-1.566-.604-1.566-1.535 0-.516.242-.647.242-.934 0-.33-.227-.574-.599-.574-.423 0-.864.647-.864 1.566 0 1.48 1.266 2.57 2.787 2.57 1.535 0 2.701-1.163 2.701-2.656 0-1.623-1.166-2.267-2.472-2.655-1.209-.372-1.792-.818-1.792-1.666 0-.845.626-1.45 1.463-1.45.867 0 1.565.617 1.577 1.465.016.388.285.617.599.617a.592.592 0 0 0 .61-.647c-.027-1.48-1.263-2.543-2.771-2.543zm6.171 9.52c.683 0 1.21-.23 1.21-.69a.57.57 0 0 0-.557-.574c-.2 0-.341.085-.668.085-.882 0-1.577-.76-1.577-1.65 0-.962.71-1.725 1.608-1.725 1.009 0 1.65.775 1.65 1.895v2.054c0 .36.284.604.625.604.327 0 .61-.244.61-.604v-2.097c0-1.72-1.178-2.984-2.858-2.984-1.566 0-2.86 1.22-2.86 2.856 0 1.58 1.282 2.83 2.817 2.83zm6.257 3.848c1.535 0 2.701-1.163 2.701-2.656 0-1.635-1.166-2.267-2.472-2.655-1.209-.387-1.792-.818-1.792-1.666s.64-1.465 1.463-1.465c.84 0 1.577.604 1.577 1.535 0 .519-.241.647-.241.934 0 .33.226.574.583.574.441 0 .882-.647.882-1.566 0-1.48-1.278-2.57-2.801-2.57-1.535 0-2.687 1.163-2.687 2.656 0 1.623 1.152 2.267 2.46 2.655 1.224.372 1.804.818 1.804 1.666 0 .86-.64 1.45-1.462 1.45-.883 0-1.566-.601-1.578-1.465-.015-.388-.3-.604-.598-.604-.327 0-.626.216-.61.631.011 1.499 1.247 2.546 2.77 2.546zm6.171-3.849c.795 0 1.424-.229 1.862-.503.426-.272.595-.504.595-.76 0-.272-.2-.516-.568-.516-.441 0-.795.66-1.877.66-.952 0-1.707-.76-1.707-1.722 0-.95.725-1.724 1.635-1.724.982 0 1.508.647 1.508 1.062 0 .116-.085.174-.2.174h-1.194c-.326 0-.568.216-.568.503 0 .314.242.546.568.546h1.636c.625 0 1.009-.33 1.009-.89 0-1.408-1.194-2.512-2.774-2.512-1.566 0-2.83 1.263-2.83 2.84s1.312 2.842 2.905 2.842z" fill="#00D639" />
      </>
    ),
  },
  gmail: {
    name: "Gmail",
    viewBox: "0 0 256 204",
    tile: "#fff",
    body: (p) => (
      <>
        <defs>
          <linearGradient id={p + "bmgmailSVGHzDbHcwG"} x1="165" x2="165" y1="44" y2="166" gradientUnits="userSpaceOnUse">
            <stop stopColor="#60d673" />
            <stop offset=".17" stopColor="#42c868" />
            <stop offset=".39" stopColor="#0ebc5f" />
            <stop offset=".62" stopColor="#00a9bb" />
            <stop offset=".86" stopColor="#3c90ff" />
            <stop offset="1" stopColor="#3186ff" />
          </linearGradient>
          <linearGradient id={p + "bmgmailSVG41ATXboZ"} x1="8" x2="184" y1="46.13" y2="46.13" gradientUnits="userSpaceOnUse">
            <stop offset=".08" stopColor="#ff63a0" />
            <stop offset=".3" stopColor="#fc413d" />
            <stop offset=".5" stopColor="#fc413d" />
            <stop offset=".65" stopColor="#fc413d" />
            <stop offset=".72" stopColor="#fc5c30" />
            <stop offset=".86" stopColor="#feb10c" />
            <stop offset=".91" stopColor="#fec700" />
            <stop offset=".96" stopColor="#ffdb0f" />
          </linearGradient>
        </defs>
        <path fill={"url(#" + p + "bmgmailSVGHzDbHcwG)"} d="M146 44h38v110c0 6.627-5.373 12-12 12h-20a6 6 0 0 1-6-6z" transform="translate(-11.636 -37.818)scale(1.45454)" />
        <path fill="#fc413d" d="M55.273 26.182H0v160c0 9.638 7.816 17.454 17.455 17.454h29.09a8.727 8.727 0 0 0 8.728-8.728z" />
        <path fill={"url(#" + p + "bmgmailSVG41ATXboZ)"} d="M39.226 30.456c-8.033-6.752-20.018-5.714-26.77 2.319c-6.752 8.032-5.714 20.017 2.319 26.77l76.078 63.949a8 8 0 0 0 10.295 0l76.078-63.95c8.032-6.752 9.07-18.737 2.318-26.77c-6.752-8.032-18.737-9.07-26.769-2.318L96 78.18z" transform="translate(-11.636 -37.818)scale(1.45454)" />
      </>
    ),
  },
  whatsapp: {
    name: "WhatsApp",
    viewBox: "0 0 256 258",
    tile: "#fff",
    body: (p) => (
      <>
        <defs>
          <linearGradient id={p + "bmwhatsappSVGK3KZq49U"} x1="50%" x2="50%" y1="100%" y2="0%">
            <stop offset="0%" stopColor="#1faf38" />
            <stop offset="100%" stopColor="#60d669" />
          </linearGradient>
          <linearGradient id={p + "bmwhatsappSVGefMkoEOd"} x1="50%" x2="50%" y1="100%" y2="0%">
            <stop offset="0%" stopColor="#f9f9f9" />
            <stop offset="100%" stopColor="#fff" />
          </linearGradient>
        </defs>
        <path fill={"url(#" + p + "bmwhatsappSVGK3KZq49U)"} d="M5.463 127.456c-.006 21.677 5.658 42.843 16.428 61.499L4.433 252.697l65.232-17.104a123 123 0 0 0 58.8 14.97h.054c67.815 0 123.018-55.183 123.047-123.01c.013-32.867-12.775-63.773-36.009-87.025c-23.23-23.25-54.125-36.061-87.043-36.076c-67.823 0-123.022 55.18-123.05 123.004" />
        <path fill={"url(#" + p + "bmwhatsappSVGefMkoEOd)"} d="M1.07 127.416c-.007 22.457 5.86 44.38 17.014 63.704L0 257.147l67.571-17.717c18.618 10.151 39.58 15.503 60.91 15.511h.055c70.248 0 127.434-57.168 127.464-127.423c.012-34.048-13.236-66.065-37.3-90.15C194.633 13.286 162.633.014 128.536 0C58.276 0 1.099 57.16 1.071 127.416m40.24 60.376l-2.523-4.005c-10.606-16.864-16.204-36.352-16.196-56.363C22.614 69.029 70.138 21.52 128.576 21.52c28.3.012 54.896 11.044 74.9 31.06c20.003 20.018 31.01 46.628 31.003 74.93c-.026 58.395-47.551 105.91-105.943 105.91h-.042c-19.013-.01-37.66-5.116-53.922-14.765l-3.87-2.295l-40.098 10.513z" />
        <path fill="#fff" d="M96.678 74.148c-2.386-5.303-4.897-5.41-7.166-5.503c-1.858-.08-3.982-.074-6.104-.074c-2.124 0-5.575.799-8.492 3.984c-2.92 3.188-11.148 10.892-11.148 26.561s11.413 30.813 13.004 32.94c1.593 2.123 22.033 35.307 54.405 48.073c26.904 10.609 32.379 8.499 38.218 7.967c5.84-.53 18.844-7.702 21.497-15.139c2.655-7.436 2.655-13.81 1.859-15.142c-.796-1.327-2.92-2.124-6.105-3.716s-18.844-9.298-21.763-10.361c-2.92-1.062-5.043-1.592-7.167 1.597c-2.124 3.184-8.223 10.356-10.082 12.48c-1.857 2.129-3.716 2.394-6.9.801c-3.187-1.598-13.444-4.957-25.613-15.806c-9.468-8.442-15.86-18.867-17.718-22.056c-1.858-3.184-.199-4.91 1.398-6.497c1.431-1.427 3.186-3.719 4.78-5.578c1.588-1.86 2.118-3.187 3.18-5.311c1.063-2.126.531-3.986-.264-5.579c-.798-1.593-6.987-17.343-9.819-23.64" />
      </>
    ),
  },
  resend: {
    name: "Resend",
    viewBox: "0 0 256 256",
    tile: "#fff",
    body: () => (
      <>
        <path d="M156.575 0c49.582 0 79.07 29.488 79.07 68.632s-29.488 68.632-79.07 68.632h-25.052L256 256h-87.942l-94.729-90.03c-6.784-6.263-9.916-13.57-9.916-19.833c0-8.873 6.263-16.701 18.267-20.094l48.8-13.048c18.527-4.958 31.314-19.31 31.314-38.1c0-22.964-18.79-36.273-42.014-36.273H0V0z" />
      </>
    ),
  },
  composio: {
    name: "Composio",
    viewBox: "0 0 256 297",
    tile: "#fff",
    body: () => (
      <>
        <path d="m152.928 1.72l.685.299l89.596 41.38C251.07 46.944 256 54.796 256 63.322V98.37c0 12.785-10.89 22.883-23.612 21.9l-101.453-7.573v71.251l101.438-7.573l1.189-.06c12.183-.298 22.433 9.541 22.362 21.888l-.001 13.984l.045.283c.039.388.024.772-.04 1.142l-.004 19.638c0 8.592-5.057 16.328-12.776 19.917l-89.518 41.301c-14.593 6.758-31.182-3.882-31.182-19.917l-.003-30.889l-37.3 7.633c-13.608 2.794-26.402-7.648-26.402-21.536l-.003-31.916l-35.13 2.63C10.908 201.37 0 191.304 0 178.57v-60.497c0-12.79 10.899-22.892 23.625-21.9l35.115 2.62l.003-31.908c0-13.888 12.793-24.33 26.398-21.536l37.304 7.627l.003-31.026c0-15.732 16.08-26.253 30.48-20.23m80.106 183.117l-102.1 7.62v40.807l116.503-23.826l.002-11.267l-.013-.72c-.35-7.404-6.838-13.203-14.392-12.614M67.23 107.934V188.7l55.219-4.12v-72.52zm63.705-44.557v40.808l102.085 7.62l.74.04c7.465.181 13.754-5.862 13.754-13.476l-.002-11.152z" />
      </>
    ),
  },
};

/** The mark for a tool, by id or by the name people write ("Total Recall", "totalrecall", "WhatsApp Business"). */
export const markOf = (tool: string): Mark | undefined => {
  const key = String(tool || "").trim().toLowerCase().replace(/\s+/g, "");
  return MARKS[key] || MARKS[key.replace(/business$/, "")];
};
