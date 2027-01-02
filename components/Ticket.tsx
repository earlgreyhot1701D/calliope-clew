// Job: One gig stub on the rope: venue, date, minutes, audience, how it landed, the stub number, and Edit and Delete or a "sample gig" label.
import type { GigView } from "../lib/ui/model";
import Tally from "./Tally";

type Actions = { editHref: string; onDelete: () => void } | null;
export default function Ticket({ gig, actions = null, sample = false }: { gig: GigView; actions?: Actions; sample?: boolean }) {
  return (
    <div className="ticket">
      <div className="stub">
        <h3>{gig.venue}</h3>
        <p>
          {[gig.dateText, gig.minutes === null ? null : `${gig.minutes} min`, gig.audience].filter((part) => part).join(" · ")}
        </p>
        <p className="reaction">
          {gig.mark !== null ? <Tally mark={gig.mark} /> : null}
          {gig.mark !== null && gig.note ? " · " : null}
          {gig.note}
        </p>
        <small>{gig.stub}</small>
        {sample ? <small className="sample">sample gig</small> : null}
        {actions ? (
          <span className="stub-actions">
            <a href={actions.editHref}>
              Edit<span className="sr"> the gig at {gig.venue}</span>
            </a>
            <button type="button" onClick={actions.onDelete}>
              Delete<span className="sr"> the gig at {gig.venue}</span>
            </button>
          </span>
        ) : null}
      </div>
    </div>
  );
}