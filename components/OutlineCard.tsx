// Job: One numbered outline row: title, tally mark or "New", minutes, why it was picked, and the move, swap and remove links.
'use client';
import { useState } from "react";
import { markFor } from "../lib/ui/tally";
import Tally from "./Tally";

export type DisplayRow = { segmentId: string; title: string; minutes: number; why: string; mark: number | null };
export type SwapOption = { id: string; title: string; minutes: number; average: number | null };
type Controls = { index: number; count: number; onUp: () => void; onDown: () => void; onRemove: () => void; swapOptions?: SwapOption[]; onSwap?: (id: string) => void };

export default function OutlineCard({ row, number, controls, delay }: { row: DisplayRow; number: number; controls?: Controls; delay?: number }) {
  const key = row.segmentId;
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState("");
  const close = () => {
    setOpen(false);
    setChoice("");
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-ctl="${key}-swap"]`)?.focus());
  };
  return (
    <div className={`paper row${delay === undefined ? "" : " pin-in"}`} style={delay === undefined ? undefined : { animationDelay: `${delay}ms` }}>
      <a href={`/segments/${encodeURIComponent(row.segmentId)}`}>
        <b className="num">{number}.</b>
        <strong>{row.title}</strong>
      </a>
      <Tally mark={row.mark} />
      <span>{row.minutes} min</span>
      <small>
        <b>Why this one</b> · {row.why}
      </small>
      {controls ? (
        <div className="ctl">
          <button type="button" data-ctl={`${key}-up`} disabled={controls.index === 0} aria-describedby={controls.index === 0 ? `${key}-first` : undefined} onClick={controls.onUp}>
            Move up
          </button>
          <button type="button" data-ctl={`${key}-down`} disabled={controls.index === controls.count - 1} aria-describedby={controls.index === controls.count - 1 ? `${key}-last` : undefined} onClick={controls.onDown}>
            Move down
          </button>
          {controls.onSwap ? (
            <button type="button" data-ctl={`${key}-swap`} aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
              Swap
            </button>
          ) : null}
          <button type="button" data-ctl={`${key}-remove`} onClick={controls.onRemove}>
            Remove
          </button>
          {controls.index === 0 ? <small id={`${key}-first`}>First card, so it cannot move up.</small> : null}
          {controls.index === controls.count - 1 ? <small id={`${key}-last`}>Last card, so it cannot move down.</small> : null}
        </div>
      ) : null}
      {open && controls?.onSwap ? (
        <fieldset className="swap" onKeyDown={(e) => e.key === "Escape" && close()}>
          <legend>Swap {row.title} for</legend>
          {(controls.swapOptions ?? []).length === 0 ? <p>Nothing else you own fits in the time left.</p> : null}
          {(controls.swapOptions ?? []).map((o) => (
            <label key={o.id} className="field">
              <input type="radio" name={`swap-${key}`} value={o.id} checked={choice === o.id} onChange={() => setChoice(o.id)} />
              <span>
                {o.title} · <Tally mark={markFor(o.average)} /> · {o.minutes} min
              </span>
            </label>
          ))}
          <div className="line">
            <button type="button" onClick={close}>
              Cancel
            </button>
            <button type="button" disabled={choice === ""} onClick={() => controls.onSwap?.(choice)}>
              Swap
            </button>
          </div>
        </fieldset>
      ) : null}
    </div>
  );
}
