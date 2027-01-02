// Job: The one "How did it land?" note at the top of The Memory for an outline whose event date has passed and has no gig yet.
'use client';
import { useEffect, useState } from "react";
import { dismissNudge, loadAdditions, loadMerged, todayIso } from "../lib/demo-store.js";
import { nudgeFor } from "../lib/nudge.js";
import { shortDate } from "../lib/ui/dates";
import { sampleData } from "../lib/ui/demo";
type Due = { id: string; event: string; eventDate: string };
export default function ReturnNudge() {
  const [due, setDue] = useState<Due | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    try {
      const { additions } = loadAdditions(window.localStorage);
      const data = loadMerged(sampleData, window.localStorage).data;
      const found = nudgeFor(data, additions.dismissed, todayIso());
      if (found) setDue({ id: found.id, event: found.invite.event, eventDate: found.eventDate });
    } catch {
      // No storage, no nudge. The Memory itself still draws.
    }
  }, []);
  if (!due) return null;
  function dismiss() {
    let saved = false;
    try {
      saved = dismissNudge({ storage: window.localStorage, fixture: sampleData, outlineId: due!.id }).ok;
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
