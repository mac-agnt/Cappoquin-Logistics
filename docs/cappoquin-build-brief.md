# Cappoquin Logistics on Pulse: page build brief

Read this, then `CLAUDE.md`, then `docs/superpowers/specs/2026-12-01-premium-ui-design.md`. Build only the files your task names.

## The client and the story

Cappoquin Logistics & Document Storage, Dungarvan, Co. Waterford. Decision maker: **Thomas Kiely, CEO**. Three divisions: transport (about 528 jobs in a day's run), warehousing (Navitas WMS, one customer on Total Recall), document storage (Total Recall). They already run **Eureka** (TMS), **Navitas**, **Total Recall**, **Sage**, email, customer portals and tracking. Pulse is the operational workspace that sits above those systems.

Proposition: *from customer email to dispatch, delivery and billing, without entering the same information twice.* The client must leave believing the repetitive admin around his existing systems shrinks while he keeps control.

## Hard rules (from the client brief; they override everything)

- Frontend only. Everything is simulated. Never claim a live integration, never say an email was sent, a document submitted, or a printer finished. Say "simulated" where an action would touch Eureka, Navitas, Total Recall, Sage, email or the print queue (use `SimNote` / `SysTag` from `kit.tsx`).
- Print states are distinct: prepared, print requested, confirmed printed. Only a person pressing "Confirm printed" makes it printed.
- Never save a price when the job or the spoken amount is ambiguous. Never guess transport-critical measurements (weight, pallets, delivery address, date). Never invent binding tariffs or auto-approve irregular pricing. Never invent revenue, profit or savings.
- Navitas and Total Recall are systems of record: Pulse reads them and raises tasks/exceptions; it does not write inventory freely.
- Fictional metadata only. Demo signatures are labelled as demo. The physical signed POD stays the real record; Pulse never generates a delivery confirmation.
- The demo shows nothing broken: no failed syncs. Business exceptions (missing weight, short delivery, temperature reading) are fine.
- Copy: plain, specific, sentence case. No exclamation marks. **No em dashes or en dashes anywhere** (use commas, colons, full stops). No "Welcome to", no hype words. Irish English spelling.

## Data and state (read these files, do not edit them)

- `src/ops/types.ts`: the model. `src/ops/seed.ts`: the seeded data and `HERO` ids. `src/ops/store.ts`: `useOps()`, `setUi`, `openOps(page, uiPatch)`, `openPage`, and every action (processInbound, editDraftField, askCustomer, approveDraft, rejectDraft, attachToExisting, closeDuplicate, markRead, assignJob, assignDriver, preparePack, requestPrint, confirmPrinted, releaseRoute, priceJob, priceBatch, unpriceJob, scanPod, attachPod, flagPod, preparePodReply, postToSage, assignWhException, resolveWhException, assignRequest, advanceBox, logEvent). `src/ops/derive.ts`: `derive(s)` (all totals, memoised), `readiness`, `suggest`, `routeLoad`, `suggestRoute`, `searchJobs`. `src/ops/time.ts`: formatters (`fmtDay`, `fmtStamp`, `fmtTime`, `fmtAgo`, `euro`, `kg`, `num`). `src/ops/nav.ts`: the tabs for each page.
- **Do not edit anything in `src/ops/`**, nor `PulseLogic.js`, `data.js`, `AppShell.tsx`, `ui.tsx`, `ui.css`, `pulse.css`, `shell.css`, `kit.tsx`, `ops.css`. If an action you need is missing, keep the state in your component and say so in your report.
- Every action already writes an Activity event and commits; all pages re-render from `useOps()`. Totals must come from `derive()` so they agree across pages.
- Page tabs: read and write them through the store (`s.ui.transportTab`, `setUi({transportTab:"review"})` etc.) so Helios links and the top bar crumb can deep-link. Render tabs with `Tabs` or `Seg` from `ui.tsx` inside `PageHead`'s children.

## Shared kit (`src/views/pages/ops/kit.tsx`, styles `src/styles/ops.css`)

`SysTag`, `SimNote`, `JobStatusChip`, `PrintChip`, `PodChip`, `Facts`, `toast(text, sub?)` + `<Toaster/>`, `DocketPaper({job, customer, copy, signed, compact})`, `EmailView({inbound, customer, onOpenAttachment, activeAttachment})`, `JobDrawer` (opens on `setUi({jobId})`), `JobLink`, `placeOneLine`, `placeLines`, `loadLine`, `custOf`, `when`. Every page renders `<JobDrawer/>` and `<Toaster/>` once (the placeholders already do).

## Look

Light "Cappoquin" theme: navy accent `var(--accent)`, muted blue `var(--brand-blue)`, gold `var(--brand-gold)` only for tiny brand details. Tokens only. Dense but readable working interfaces: compact tables (`.ui-table`), aligned cards, consistent 12px gutters, useful document previews, clear status chips. Not every page is a KPI dashboard: at most one compact stat row per page. No mono uppercase eyebrows. Each page opens with `PageHead` (title, one meta line from real counts, at most one `solid` button). Every important button gives a visible result (state change + `toast`).

Layout rules: no `vw`/`vh`/`dvh` (use `calc(N * var(--avw))`), no `@media` width breakpoints (use `@container` queries; `.ui-page` is a container, or `@container app (max-width: …)`). Your CSS lives in your own file with your own class prefix, imported from your page. Narrow screens: split panes stack in one column below about 900px container width. Motion: transform and opacity only, under 300ms for frequent actions; respect reduced motion (global rule already in pulse.css).

## Verify before you report

1. `npx tsc --noEmit -p tsconfig.json` passes (do not run `npm run typecheck`).
2. Dev server already running at **http://localhost:5183** (do not start another). In the built-in browser open your own tab (`tabs_create`, then `navigate` to `http://localhost:5183/?scale=off`), don't front it, don't touch other tabs. Navigate by JS-clicking the rail row whose text matches your page (`[...document.querySelectorAll('.sn-row')].find(b => b.textContent.startsWith('Transport')).click()`). Exercise the main flow, check `read_console_messages` for errors, check at a narrow width too (`resize_window` on your tab, then restore `desktop`). Close your tab when done.
3. Report: files changed, what the page does, the hero flow step by step as you verified it, any gap in the store you had to work around.
