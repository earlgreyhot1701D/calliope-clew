// Job: The one "How did it land?" note at the top of The Memory for an outline whose event date has passed and has no gig yet.
'use client';
import { useEffect, useState } from "react";
import { accountDismissed, dismissForAccount } from "../lib/account-nudge.js";
import { dismissNudge, loadAdditions, loadMerged, todayIso } from "../lib/demo-store.js";
import { nudgeFor } from "../lib/nudge.js";
import { shortDate } from "../lib/ui/dates";
import { sampleData } from "../lib/ui/demo";
import { useMode } from "./ModeProvider";
type Due = { id: string; event: string; eventDate: string };
export default function ReturnNudge() {
  const { mode, id: speakerId, data: accountData } = useMode();
  const account = mode === "account" && accountData && speakerId;
  const [due, setDue] = useState<Due | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    try {
      // Signed in, the outlines and gigs are the speaker's own; the dismissed list stays in this browser either way.
      const data = account ? accountData : loadMerged(sampleData, window.localStorage).data;
      const dismissed = account ? accountDismissed(window.localStorage, speakerId) : loadAdditions(window.localStorage).additions.dismissed;
      const found = nudgeFor(data, dismissed, todayIso());
      setDue(found ? { id: found.id, event: found.invite.event, eventDate: found.eventDate } : null);
    } catch {
      // No storage, no nudge. The Memory itself still draws.
    }
  }, [account, accountData, speakerId]);
  if (!due) return null;
  function dismiss() {
    let saved = false;
    try {
      saved = account ? dismissForAccount(window.localStorage, speakerId as string, due!.id) : dismissNudge({ storage: window.localStorage, fixture: sampleData, outlineId: due!.id }).ok;
    } catch {
      saved = false;
    }
    if (saved) setDue(null);
    else setFailed(true);
  }
  return (
    <div className="tag nudge" role="status">
      You gave {due.event} on {shortDate(due.eventDate)}. How did it land?{" "}
      <a href={`/memory/log?outline=${encodeURIComponent(due.id)}`}>Log it</a>{" "}
      <button type="button" aria-label="Dismiss this note" onClick={dismiss}>
        x
      </button>
      {failed ? <span className="flag"> This browser would not let us save that, so the note will come back.</span> : null}
    </div>
  );
}
