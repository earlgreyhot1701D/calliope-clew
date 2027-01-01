// Job: The back card of a segment: the gigs that used it with a tally each, and its sources.
import type { SegmentView } from "../lib/ui/model";
import NotBuiltButton from "./NotBuiltButton";
import Tally from "./Tally";

export default function UsageCard({ segment }: { segment: SegmentView }) {
  return (
    <div className="paper reverse">
      <h2>Used in these talks</h2>
      {segment.used.length === 0 ? <p>No past talks yet.</p> : null}
      {segment.used.map((u) => (
        <div className="entry" key={u.gigId}>
          <span>
            {u.dateText} · {u.venue}
          </span>
          {u.mark !== null ? <Tally mark={u.mark} /> : <span>No rating</span>}
        </div>
      ))}
      <h3>Sources</h3>
      {segment.sources.length === 0 ? <p>No sources yet.</p> : null}
      {segment.sources.map((s, i) => (
        <p key={i}>
          {s.citation}, checked {s.checkedText}
        </p>
      ))}
      <NotBuiltButton title="Add a source" body="Adding a source arrives in a later block. Nothing was saved.">
        Add a source
      </NotBuiltButton>
    </div>
  );
}