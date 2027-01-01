// Job: The written empty, not-found and error states, so no screen is ever blank.
import NotBuiltButton from "./NotBuiltButton";

export type EmptyKind = "no-talks" | "no-outline" | "no-gigs" | "no-segments" | "not-found" | "error";

export default function EmptyState({ kind }: { kind: EmptyKind }) {
  switch (kind) {
    case "no-talks":
      return (
        <div className="paper pin" role="status">
          <h2>No talks yet.</h2>
          <p>Add a talk and your outline will build here.</p>
          <NotBuiltButton title="Add a talk" body="Adding a talk arrives in a later block. Nothing was added.">
            Add a talk
          </NotBuiltButton>
        </div>
      );
    case "no-outline":
      return (
        <div className="paper pin" role="status">
          <h2>No outline yet.</h2>
          <p>Press Build it on the invite and your outline will show here.</p>
        </div>
      );
    case "no-gigs":
      return (
        <div className="ticket">
          <div className="stub" role="status">
            <h3>No gigs yet.</h3>
            <p>Log your first one.</p>
            <NotBuiltButton title="Log a gig" body="Logging a gig arrives in a later block. Nothing was saved.">
              Log a gig
            </NotBuiltButton>
          </div>
        </div>
      );
    case "no-segments":
      return (
        <div className="paper pin" role="status">
          <h2>No segments yet.</h2>
          <p>Segments show up here once you add a talk.</p>
          <a href="/">Back to your outline</a>
        </div>
      );
    case "not-found":
      return (
        <div className="paper pin" role="status">
          <h2>That page is not on the board.</h2>
          <p>The segment you asked for is not here.</p>
          <a href="/">Back to your outline</a>
        </div>
      );
    default:
      return (
        <div className="tag" role="alert">
          The sample data could not be read, so this screen is empty. Reload the page to try again.
        </div>
      );
  }
}