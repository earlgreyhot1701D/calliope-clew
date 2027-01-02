// Job: The Memory screen: a hidden page heading, then the search, filters and gig stubs, or a written empty state.
import type { Model } from "../lib/ui/model";
import EmptyState from "./EmptyState";
import MemoryBoard from "./MemoryBoard";

export default function MemoryScreen({ model, onChanged }: { model: Model; onChanged?: () => void }) {
  return (
    <main>
      <h1 className="sr">The Memory</h1>
      {model.gigs.length === 0 ? (
        <section>
          <h2 className="title-tape">The Memory</h2>
          <div id="tickets">
            <EmptyState kind="no-gigs" />
          </div>
        </section>
      ) : (
        <MemoryBoard gigs={model.gigs} dateOptions={model.dateOptions} audienceOptions={model.audienceOptions} onChanged={onChanged} />
      )}
    </main>
  );
}