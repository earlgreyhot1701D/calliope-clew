// Job: The Segment screen for one segment id: the picker and tabs with the front and back cards.
import type { Model } from "../lib/ui/model";
import SegmentCard from "./SegmentCard";
import SegmentViewer from "./SegmentViewer";
import UsageCard from "./UsageCard";

export default function SegmentScreen({ model, id, onChanged = () => {} }: { model: Model; id: string; onChanged?: () => void }) {
  const segment = model.segments[id];
  if (!segment) return null;
  return (
    <main>
      <SegmentViewer
        groups={model.groups}
        currentId={segment.position === null ? null : segment.id}
        position={segment.position}
        count={model.liveIds.length}
        previousId={segment.previousId}
        nextId={segment.nextId}
        front={<SegmentCard segment={segment} />}
        back={<UsageCard segment={segment} onChanged={onChanged} />}
      />
    </main>
  );
}