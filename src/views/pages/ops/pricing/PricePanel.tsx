/* The right of the pricing queue: agreed rate against the illustrative suggestion, the three ways
   to price (agreed rate, accept the suggestion, voice) plus a typed fallback, and the comparable
   jobs the suggestion came from. Presentational: Queue.tsx holds the state and does the saving. */

import type { CSSProperties, RefObject } from "react";
import { Btn, Card, Chip, Kbd, Menu } from "../../../../components/ui";
import type { Suggestion } from "../../../../ops/derive";
import { fmtDay, kg } from "../../../../ops/time";
import type { Customer, Job, OpsState, PriceMethod } from "../../../../ops/types";
import { SimNote, custOf } from "../kit";
import { Ico, P } from "./icons";
import { fmtAmount, type ParsedPrice } from "./parse";

export type VoicePhase = "idle" | "listening" | "hearing" | "ready";
export interface VoiceCmd {
  jobId: string;
  text: string;
  parsed: ParsedPrice;
}

export const actionLabel = (p: ParsedPrice) =>
  p.reason ? "Nothing saved" : p.amount != null ? "Save and move to next" : p.skip ? "Skip, come back to it later" : p.next ? "Move to the next job" : "Nothing to do";

export function PricePanel(props: {
  s: OpsState;
  job: Job;
  customer?: Customer;
  sg: Suggestion;
  phase: VoicePhase;
  words: string[];
  shown: number;
  cmd: VoiceCmd | null;
  samples: string[];
  confirmRef: RefObject<HTMLButtonElement>;
  onVoice: (phrase?: string) => void;
  onCancelVoice: () => void;
  onConfirm: () => void;
  onAccept: (amount: number, method: PriceMethod) => void;
  typed: string;
  typedParsed: ParsedPrice;
  typedTried: boolean;
  onTyped: (v: string) => void;
  onTypedEnter: () => void;
  onTypedClear: () => void;
}) {
  const { s, job, customer, sg, phase, words, shown, cmd } = props;
  const kind = customer?.pricing.kind || "quote";
  const agreedLabel = kind === "template" ? "Template rate" : "Agreed rate";
  const comps = sg.comparables;
  const lo = Math.min(...comps.map((c) => c.amount), sg.amount, sg.agreed ?? sg.amount);
  const hi = Math.max(...comps.map((c) => c.amount), sg.amount, sg.agreed ?? sg.amount);
  const pos = (a: number) => (hi === lo ? 50 : ((a - lo) / (hi - lo)) * 100);
  const diff = sg.agreed != null ? sg.amount - sg.agreed : null;

  const tp = props.typedParsed;
  const typedBad = !!props.typed.trim() && !!tp.reason;
  const typedHint = !props.typed.trim()
    ? "Accepts 145, €145 or 145 next. Enter saves."
    : tp.reason
      ? tp.reason + ". " + (tp.detail || "")
      : tp.amount != null
        ? "Enter saves " + fmtAmount(tp.amount) + " on " + job.ref + " and opens the next job."
        : tp.skip
          ? "Enter skips this job for now."
          : "Enter moves to the next job.";

  return (
    <>
      <Card className="pr-price" style={{ "--i": 2 } as CSSProperties} title={"Price " + job.ref} meta={customer?.short + " · " + (kind === "quote" ? "no agreed rate" : agreedLabel.toLowerCase() + " on file")}>
        <div className="pr-compare">
          <div className={"pr-tile" + (sg.agreed == null ? " is-none" : "")}>
            <small>{agreedLabel}</small>
            <b>{sg.agreed != null ? fmtAmount(sg.agreed) : "None"}</b>
            <span>
              {sg.agreed != null
                ? job.pallets + (job.pallets === 1 ? " pallet" : " pallets") + ", " + job.region + " zone, from the " + (kind === "rate" ? "rate card" : "template")
                : (customer?.short || "This customer") + " is priced job by job"}
            </span>
          </div>
          <div className="pr-tile is-sugg">
            <small>
              Suggestion {sg.basis === "comparables" && <Chip tone="accent">Illustrative</Chip>}
            </small>
            <b>{fmtAmount(sg.amount)}</b>
            <span>
              {sg.basis !== "comparables"
                ? "Regular load: the " + agreedLabel.toLowerCase() + " applies"
                : sg.spread
                  ? "Middle of " + comps.length + " comparable jobs, " + fmtAmount(sg.spread[0]) + " to " + fmtAmount(sg.spread[1])
                  : "Few comparable jobs: from distance and pallets only"}
              {diff != null && diff !== 0 ? ". " + fmtAmount(Math.abs(diff)) + (diff > 0 ? " above" : " below") + " the " + agreedLabel.toLowerCase() : ""}
            </span>
          </div>
        </div>

        {comps.length >= 2 && (
          <div className="pr-range" aria-label={"Comparable prices from " + fmtAmount(lo) + " to " + fmtAmount(hi)}>
            <div className="pr-range-track">
              {comps.map((c) => (
                <i key={c.id} className="pr-range-dot" style={{ left: pos(c.amount) + "%" }} title={custOf(s, c.customerId)?.short + ", " + c.town + ", " + fmtAmount(c.amount)} />
              ))}
              {sg.agreed != null && <span className="pr-range-mark is-agreed" style={{ left: pos(sg.agreed) + "%" }} title={agreedLabel + " " + fmtAmount(sg.agreed)} />}
              <span className="pr-range-mark" style={{ left: pos(sg.amount) + "%" }} title={"Suggestion " + fmtAmount(sg.amount)} />
            </div>
            <div className="pr-range-scale">
              <span>{fmtAmount(lo)}</span>
              <span className="pr-range-key">
                <i className="is-dot" /> past jobs <i className="is-sugg" /> suggestion
                {sg.agreed != null && (
                  <>
                    <i className="is-agreed" /> {kind === "template" ? "template" : "agreed"}
                  </>
                )}
              </span>
              <span>{fmtAmount(hi)}</span>
            </div>
          </div>
        )}

        <div className="pr-methods">
          <Btn
            disabled={sg.agreed == null}
            onClick={() => sg.agreed != null && props.onAccept(sg.agreed, kind === "rate" ? "rate" : "template")}
            title={sg.agreed == null ? (customer?.short || "This customer") + " has no agreed rate" : undefined}
          >
            {sg.agreed != null ? "Use " + agreedLabel.toLowerCase() + " " + fmtAmount(sg.agreed) : "No agreed rate"}
          </Btn>
          <Btn variant="primary" icon={<Ico d={P.check} size={14} sw={2.2} />} onClick={() => props.onAccept(sg.amount, "suggested")}>
            Accept {fmtAmount(sg.amount)}
          </Btn>
        </div>

        <div className={"pr-voice is-" + phase}>
          <div className="pr-voice-row">
            <button
              type="button"
              className="pr-mic"
              aria-label={phase === "idle" || phase === "ready" ? "Price by voice" : "Stop listening"}
              aria-pressed={phase === "listening" || phase === "hearing"}
              onClick={() => (phase === "listening" || phase === "hearing" ? props.onCancelVoice() : props.onVoice())}
            >
              <span className="pr-mic-ring" aria-hidden="true" />
              <Ico d={P.mic} size={22} sw={1.9} />
            </button>
            <div className="pr-voice-text">
              <b>
                {phase === "idle" ? "Price by voice" : phase === "listening" ? "Listening" : phase === "hearing" ? "Hearing you" : "Check what Pulse heard"}
                {phase === "idle" && <Kbd>V</Kbd>}
              </b>
              {phase === "listening" ? (
                <span className="pr-wave" aria-hidden="true">
                  {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                    <i key={i} style={{ "--w": i } as CSSProperties} />
                  ))}
                </span>
              ) : (
                <span>{phase === "idle" ? "Say the price and what to do next. Pulse shows what it heard before anything is saved." : phase === "hearing" ? "Writing down what you said" : "Confirm to save, or cancel"}</span>
              )}
            </div>
            <Menu
              align="end"
              label="Sample phrases"
              trigger={(open, toggle) => (
                <Btn size="sm" variant="ghost" on={open} onClick={toggle} aria-haspopup="menu" aria-expanded={open}>
                  Try another phrase
                  <Ico d={P.chevron} size={13} />
                </Btn>
              )}
              items={props.samples.map((p) => ({ label: p, icon: <Ico d={P.phrase} size={14} />, onSelect: () => props.onVoice(p) }))}
            />
          </div>

          {phase !== "idle" && (
            <p className="pr-transcript" aria-live="polite">
              {phase === "listening" ? (
                <span className="pr-transcript-wait">Waiting for speech</span>
              ) : (
                <>
                  <span>“{words.slice(0, shown).join(" ")}</span>
                  {phase === "hearing" ? <i className="pr-caret" aria-hidden="true" /> : <span>”</span>}
                </>
              )}
            </p>
          )}

          {cmd && phase === "ready" && (
            <div className={"pr-cmd" + (cmd.parsed.reason ? " is-bad" : "")} role="group" aria-label="Interpreted command">
              {cmd.parsed.reason && (
                <div className="pr-cmd-why">
                  <b>Not saved: {cmd.parsed.reason}</b>
                  <span>{cmd.parsed.detail}</span>
                </div>
              )}
              <dl className="pr-cmd-grid">
                <div>
                  <dt>Amount</dt>
                  <dd className={cmd.parsed.reason ? "is-bad" : undefined}>
                    {cmd.parsed.amount != null
                      ? fmtAmount(cmd.parsed.amount)
                      : cmd.parsed.heard.length > 1
                        ? cmd.parsed.heard.map(fmtAmount).join(" or ")
                        : cmd.parsed.heard.length === 1
                          ? fmtAmount(cmd.parsed.heard[0])
                          : "None heard"}
                  </dd>
                </div>
                <div>
                  <dt>Job</dt>
                  <dd>{s.jobs.find((j) => j.id === cmd.jobId)?.ref || job.ref}</dd>
                </div>
                <div>
                  <dt>Action</dt>
                  <dd>{actionLabel(cmd.parsed)}</dd>
                </div>
              </dl>
              <div className="pr-cmd-actions">
                {cmd.parsed.reason ? (
                  <Btn size="sm" variant="primary" icon={<Ico d={P.mic} size={14} />} onClick={() => props.onVoice()}>
                    Say it again
                  </Btn>
                ) : (
                  <button ref={props.confirmRef} type="button" className="ui-btn is-primary is-sm pr-confirm" onClick={props.onConfirm}>
                    <Ico d={P.check} size={14} sw={2.2} />
                    Confirm
                    <kbd className="pr-kbd-on">Enter</kbd>
                  </button>
                )}
                <Btn size="sm" variant="ghost" onClick={props.onCancelVoice}>
                  Cancel <Kbd>Esc</Kbd>
                </Btn>
              </div>
            </div>
          )}
        </div>

        <div className="pr-typed-wrap">
          <label className={"pr-typed" + (typedBad && props.typedTried ? " is-bad" : "")}>
            <span className="pr-typed-label">Or type it</span>
            <input
              value={props.typed}
              onChange={(e) => props.onTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  props.onTypedEnter();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  props.onTypedClear();
                }
              }}
              placeholder="145, €145 or 145 next"
              aria-label="Type a price"
              autoComplete="off"
              spellCheck={false}
            />
            <Kbd>Enter</Kbd>
          </label>
          <p className={"pr-typed-hint" + (typedBad && props.typedTried ? " is-bad" : "")}>{typedHint}</p>
        </div>

        <SimNote>Saving writes the price to Eureka (simulated). Voice capture is simulated in this demo: no microphone is used.</SimNote>
      </Card>

      <Card
        className="pr-comps"
        pad={false}
        style={{ "--i": 3 } as CSSProperties}
        title="Comparable jobs"
        meta={comps.length ? comps.length + " past " + (comps.length === 1 ? "job" : "jobs") + " Thomas approved" : "None on file"}
      >
        {comps.length ? (
          <div className="ui-table pr-comp-table" style={{ "--cols": "minmax(0,1.1fr) minmax(0,1.5fr) 58px" } as CSSProperties}>
            {comps.map((c, i) => (
              <div key={c.id} className="ui-tr" style={{ "--i": i } as CSSProperties}>
                <span className="ui-td">
                  <span className="pr-two">
                    <b>{custOf(s, c.customerId)?.short || c.customerId}</b>
                    <small>
                      {c.town} · {fmtDay(c.date)}
                    </small>
                  </span>
                </span>
                <span className="ui-td">
                  <span className="pr-two">
                    <b>
                      {c.pallets} {c.pallets === 1 ? "pallet" : "pallets"}
                      {c.extras ? " + " + c.extras.replace(/^\d+\s*×\s*/, "") : ""}
                    </b>
                    <small>{kg(c.weightKg)}</small>
                  </span>
                </span>
                <span className="ui-td is-num">{fmtAmount(c.amount)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="pr-comps-empty">No comparable jobs on file. Price this one by hand.</p>
        )}
        <p className="pr-comps-note">
          {sg.basis !== "comparables"
            ? "A regular load, so the suggestion is the " + agreedLabel.toLowerCase() + " already on file. "
            : sg.spread
              ? "The suggestion is illustrative, worked out from " + comps.length + " comparable past jobs. "
              : "Too few comparable jobs, so the suggestion is an illustrative figure from distance and pallets only. "}
          {sg.basis === "comparables" ? "It is not a tariff, and nothing is saved until you choose a price." : "Nothing is saved until you choose a price."}
        </p>
      </Card>
    </>
  );
}
