// Job: The front card of a segment: its title, the exact words the speaker stored, and the stats line.
import type { SegmentView } from "../lib/ui/model";
import Tally from "./Tally";

export default function SegmentCard({ segment }: { segment: SegmentView }) {
  const talks = segment.used.length;
  return (
    <article className="paper pin">
      <h1>{segment.title}</h1>
      {segment.paragraphs.map((text, i) => (
        <p key={i}>{text}</p>
      ))}
      <p className="stats">
        {segment.minutes} min · {talks} {talks === 1 ? "talk" : "talks"} ·{" "}
        {segment.mark !== null && segment.averageText !== null ? (
          <>
            <Tally mark={segment.mark} /> {segment.averageText} average<span className="sr"> out of 5</span>
          </>
        ) : (
          "Unrated"
        )}
      </p>
      {segment.retired ? <p className="stats">Retired. This segment is no longer in your talk.</p> : null}
      {segment.hasEarlierVersion ? (
        <p className="stats">
          <a href={`/changes/${encodeURIComponent(segment.talkId)}?to=${segment.versionNumber}&segment=${encodeURIComponent(segment.id)}`}>What changed since the last version</a>
        </p>
      ) : null}
    </article>
  );
}