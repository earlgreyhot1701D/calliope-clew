// Job: One numbered outline row: the segment title, its tally mark, its minutes and why it was picked.
import type { PickView } from "../lib/ui/model";
import Tally from "./Tally";

export default function OutlineCard({ pick }: { pick: PickView }) {
  return (
    <div className="paper row">
      <a href={`/segments/${pick.segmentId}`}>
        <b className="num">{pick.number}.</b>
        <strong>{pick.title}</strong>
      </a>
      <Tally mark={pick.mark} />
      <span>{pick.minutes} min</span>
      <small>
        <b>Why this one</b> · {pick.why}
      </small>
    </div>
  );
}