import { Seg } from "../components/ui";
import { usePersist } from "../components/usePersist";
import type { Ev } from "./pages/work/calendar/model";
import * as M from "./topbar/model";
import { openOps, openPage, setView, useOps } from "../ops/store";
import type { ViewMode } from "../ops/types";
import "../styles/me.css";

/* The signed-in card at the foot of the rail: who you are, which view you work in
   (management or operations) and how reachable you are. Available lets everything through; Focus holds anything that isn't urgent
   until the next meeting (or an hour); Away hands approvals to your delegate.
   The top-bar island and Team today read the same status. */

const MODES = [
  { id: "available", label: "Available" },
  { id: "focus", label: "Focus" },
  { id: "away", label: "Away" },
];

function useStatus() {
  const [status, setStatus] = usePersist<M.Status>("me:status", { mode: "available" });
  const [calEvents] = usePersist<Ev[]>("cal:events", []);
  const [filled] = usePersist<string[]>("cal:filled", []);
  const pick = (id: string) => {
    const now = Date.now();
    if (id === "focus") setStatus({ mode: "focus", until: M.focusUntil(M.myMeetings(M.eventsToday(calEvents, filled), now), now) });
    else setStatus({ mode: id as M.Mode });
  };
  return { status, pick };
}

const VIEWS = [
  { id: "management", label: "Management" },
  { id: "operations", label: "Operations" },
];
const VIEW_NOTE: Record<ViewMode, string> = {
  management: "Home and Briefing first: the three divisions and what needs you.",
  operations: "Working queues first: intake, dispatch, pricing and POD.",
};

/** Management or operations: where Pulse opens you and which queues lead. */
export function MeView() {
  const s = useOps();
  const pick = (id: string) => {
    const v = id as ViewMode;
    if (v === s.view) return;
    setView(v);
    if (v === "operations") openOps("Transport", { transportTab: "intake" });
    else openPage("Home");
  };
  return (
    <div className="me-status me-view">
      <Seg size="sm" label="Your view" value={s.view} onPick={pick} items={VIEWS} />
      <p className="me-status-note" key={s.view}>
        {VIEW_NOTE[s.view]}
      </p>
    </div>
  );
}

const WORD: Record<M.Mode, string> = { available: "Available", focus: "Focus", away: "Away" };

/** Avatar, name and role. The dot on the avatar is your status. */
export function MeRow() {
  const { status } = useStatus();
  return (
    <div className="me-row">
      <div className={"me-avatar is-" + status.mode} title={WORD[status.mode]}>
        {M.ME.initials}
      </div>
      <div className="me-who">
        <div className="me-name">{M.ME.name}</div>
        <div className="me-role">
          {M.ME.org} · {M.ME.role}
        </div>
      </div>
    </div>
  );
}

/** Available, Focus or Away, and one line on what that does right now. */
export function MeStatus() {
  const { status, pick } = useStatus();
  const note =
    status.mode === "focus"
      ? "Holding updates until " + M.clock(status.until || Date.now()) + ". Urgent still gets through."
      : status.mode === "away"
        ? M.ME.delegate + " has your approvals. Urgent still gets through."
        : "Everything reaches you as it lands.";
  return (
    <div className="me-status">
      <Seg size="sm" label="Your status" value={status.mode} onPick={pick} items={MODES} />
      <p className="me-status-note" key={status.mode}>
        {note}
      </p>
    </div>
  );
}

/** The collapsed rail's avatar, with the same status dot. */
export function MeMini() {
  const { status } = useStatus();
  return (
    <div className={"me-avatar is-mini is-" + status.mode} title={M.ME.name + ", " + WORD[status.mode]}>
      {M.ME.initials}
    </div>
  );
}
