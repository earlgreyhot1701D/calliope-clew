// Job: The segment picker, the Front and Back tabs, the flip arrow and the pager around the two cards.
'use client';
import { useState, type ReactNode } from "react";
import type { Model } from "../lib/ui/model";

type Props = {
  groups: Model["groups"];
  currentId: string | null;
  position: number | null;
  count: number;
  previousId: string | null;
  nextId: string | null;
  front: ReactNode;
  back: ReactNode;
};

export default function SegmentViewer({ groups, currentId, position, count, previousId, nextId, front, back }: Props) {
  const [showBack, setShowBack] = useState(false);
  return (
    <div className="detail">
      <div className="dhead">
        <a href="/">← Back to outline</a>
        <label>
          Segment{" "}
          <select
            aria-label="Choose segment"
            value={currentId ?? ""}
            onChange={(e) => {
              if (e.target.value) window.location.href = `/segments/${encodeURIComponent(e.target.value)}`;
            }}
          >
            {currentId === null ? <option value="">Retired segment</option> : null}
            {groups.map((g) => (
              <optgroup key={g.talkTitle} label={g.talkTitle}>
                {g.segments.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>
      <div className="tabs">
        <button type="button" aria-pressed={!showBack} onClick={() => setShowBack(false)}>
          Front · Text
        </button>
        <button type="button" aria-pressed={showBack} onClick={() => setShowBack(true)}>
          Back · Usage
        </button>
      </div>
      <div className={showBack ? "pair back" : "pair"}>
        {front}
        <div className="flip">
          Flip
          <svg viewBox="0 0 80 40" aria-hidden="true">
            <path d="M4 30 Q34 5 74 20L61 5 M74 20L54 30" fill="none" stroke="currentColor" strokeWidth="4" />
          </svg>
        </div>
        {back}
      </div>
      {position !== null && previousId && nextId ? (
        <div className="pager">
          <a href={`/segments/${previousId}`} aria-label="Previous segment">‹</a>{" "}
          {position} of {count}{" "}
          <a href={`/segments/${nextId}`} aria-label="Next segment">›</a>
        </div>
      ) : null}
    </div>
  );
}