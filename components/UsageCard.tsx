// Job: The back card of a segment: the gigs that used it with a tally each, its earlier wording, and its sources.
import { splitLinks } from "../lib/links.js";
import type { SegmentView } from "../lib/ui/model";
import AddSource from "./AddSource";
import Tally from "./Tally";
export default function UsageCard({ segment, onChanged }: { segment: SegmentView; onChanged: () => void }) {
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
      {segment.earlier ? (
        <p>
          Earlier wording: {segment.earlier.mark !== null ? <Tally mark={segment.earlier.mark} /> : "No ratings"} from {segment.earlier.gigs} {segment.earlier.gigs === 1 ? "gig" : "gigs"}
        </p>
      ) : null}
      <h3>Sources</h3>
      {segment.sources.length === 0 ? <p>No sources yet.</p> : null}
      {segment.sources.map((s, i) => (
        <p key={i}>
          <strong>{s.title}</strong>{" "}
          {splitLinks(s.citation).map((piece, j) =>
            piece.href ? (
              <a key={j} href={piece.href} target="_blank" rel="noopener noreferrer">
                {piece.text}
              </a>
            ) : (
              <span key={j}>{piece.text}</span>
            ),
          )}
          , checked {s.checkedText}
        </p>
      ))}
      <AddSource segmentId={segment.id} segmentTitle={segment.title} onChanged={onChanged} />
    </div>
  );
}
