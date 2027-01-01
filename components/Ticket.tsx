// Job: One gig stub on the rope: venue, date, minutes, audience, how it landed and the stub number.
import type { GigView } from "../lib/ui/model";
import Tally from "./Tally";

export default function Ticket({ gig }: { gig: GigView }) {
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
      </div>
    </div>
  );
}