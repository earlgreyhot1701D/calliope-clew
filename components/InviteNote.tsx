// Job: The yellow sticky note with the invite (read-only here) and the "Build it" stamp.
import type { Model } from "../lib/ui/model";
import NotBuiltButton from "./NotBuiltButton";

export default function InviteNote({ invite }: { invite: Model["invite"] }) {
  return (
    <div className="paper note pin">
      <h2>{invite.event}</h2>
      <p>
        {invite.audience}
        <br />
        {invite.timeOfDay} · {invite.minutes} minutes
      </p>
      <NotBuiltButton className="stamp buildit" title="Build it" body="Building an outline from your own segments arrives in a later block. Nothing was built.">
        Build it
      </NotBuiltButton>
    </div>
  );
}