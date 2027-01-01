// Job: One numbered outline row: title, tally mark or "New", minutes, why it was picked, and the move and remove links.
import Tally from "./Tally";

export type DisplayRow = { segmentId: string; title: string; minutes: number; why: string; mark: number | null };
type Controls = { index: number; count: number; onUp: () => void; onDown: () => void; onRemove: () => void };

export default function OutlineCard({ row, number, controls, delay }: { row: DisplayRow; number: number; controls?: Controls; delay?: number }) {
  const key = row.segmentId;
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
          <button type="button" data-ctl={`${key}-remove`} onClick={controls.onRemove}>
            Remove
          </button>
          {controls.index === 0 ? <small className="sr" id={`${key}-first`}>This card is first, so it cannot move up.</small> : null}
          {controls.index === controls.count - 1 ? <small className="sr" id={`${key}-last`}>This card is last, so it cannot move down.</small> : null}
        </div>
      ) : null}
    </div>
  );
}
