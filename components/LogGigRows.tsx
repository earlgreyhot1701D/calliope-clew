// Job: The "Each segment (optional)" card of Log a gig: one row per live segment with its tally buttons, and the other-talk picks listed.
import type { GigForm } from "../lib/gig-form.js";
import TallyPick from "./TallyPick";
type Props = {
  segments: Array<{ id: string; title: string }>;
  otherPicks: Array<{ segmentId: string; title: string }>;
  form: GigForm;
  onStar: (segmentId: string, n: number) => void;
  onUsed: (segmentId: string, used: boolean) => void;
};
function statusOf(mark: { rating: number | null } | undefined): string | null {
  if (!mark) return null;
  return mark.rating === null ? "Used, no rating" : `Used, ${mark.rating} of 5`;
}
export default function LogGigRows({ segments, otherPicks, form, onStar, onUsed }: Props) {
  return (
    <div className="paper">
      <h2>Each segment (optional)</h2>
      {segments.length === 0 ? <p>This talk has no live segments to rate.</p> : null}
      {segments.map((s) => {
        const mark = form.used[s.id];
        return (
          <div className={mark ? "rowx entry" : "rowx entry unused"} key={s.id}>
            <span>
              {s.title}
              {mark ? <small className="muted"> {statusOf(mark)}</small> : null}
            </span>
            <TallyPick label={`Rating for ${s.title}`} value={mark ? mark.rating : null} onPick={(n) => onStar(s.id, n)} />
            <button type="button" className="linkish" onClick={() => onUsed(s.id, !mark)}>
              {mark ? "Not used" : "Used, no rating"}
              <span className="sr"> for {s.title}</span>
            </button>
          </div>
        );
      })}
      {otherPicks.map((p) => (
        <div className="rowx entry" key={p.segmentId}>
          <span>{p.title}</span>
          <small className="muted">From another talk, not rated here.</small>
        </div>
      ))}
    </div>
  );
}
