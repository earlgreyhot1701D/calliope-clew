// Job: The Build a talk screen: invite note, minutes and gap cards, the outline rows, the pencil sum and the stamps.
import type { Model } from "../lib/ui/model";
import EmptyState from "./EmptyState";
import GapCard from "./GapCard";
import InviteNote from "./InviteNote";
import MinutesCard from "./MinutesCard";
import NotBuiltButton from "./NotBuiltButton";
import OutlineCard from "./OutlineCard";
import PencilSum from "./PencilSum";

export default function BuildScreen({ model }: { model: Model }) {
  const outline = model.outline;
  return (
    <main>
      <h1 className="sr">Build a talk</h1>
      {model.talkCount === 0 ? (
        <section>
          <h2 className="title-tape">Your outline</h2>
          <EmptyState kind="no-talks" />
        </section>
      ) : (
        <>
          <aside id="side">
            <InviteNote invite={model.invite} />
            {outline ? <MinutesCard total={outline.total} minutes={model.invite.minutes} /> : null}
            {outline ? outline.gaps.map((topic) => <GapCard key={topic} topic={topic} />) : null}
          </aside>
          <section id="builder">
            <h2 className="title-tape">Your outline</h2>
            {outline ? (
              <>
                {outline.picks.map((pick) => (
                  <OutlineCard key={pick.segmentId} pick={pick} />
                ))}
                <div id="actions">
                  <PencilSum minutes={outline.picks.map((p) => p.minutes)} />
                  <NotBuiltButton className="stamp" id="save" title="Save this outline" body="Saving an outline arrives in a later block. Nothing was saved.">
                    Save this outline
                  </NotBuiltButton>
                  <div className="copywrap">
                    <NotBuiltButton className="stamp copy" title="Copy as script" body="Copying your outline as a script arrives in a later block. Nothing was copied.">
                      Copy as script
                    </NotBuiltButton>
                    <NotBuiltButton className="linkish" title="Download as .md" body="Downloading your outline arrives in a later block. Nothing was downloaded.">
                      or download .md
                    </NotBuiltButton>
                  </div>
                  <div id="message" role="status" />
                </div>
              </>
            ) : (
              <EmptyState kind="no-outline" />
            )}
          </section>
        </>
      )}
    </main>
  );
}