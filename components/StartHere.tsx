// Job: The "Start here" sticky note at the top of Build a talk, from start.html: three steps, an X that puts it away, and the demo line.
'use client';
import { useEffect, useState } from "react";
import { dismissStart, reopenStart, startShown } from "../lib/start-here.js";
import { useMode } from "./ModeProvider";
export default function StartHere() {
  const { mode } = useMode();
  // Drawn on the server for every first visit; hidden after mount only when this browser put it away.
  const [shown, setShown] = useState(true);
  useEffect(() => {
    try {
      const search = window.location.search;
      if (new URLSearchParams(search).get("start") === "1") {
        reopenStart(window.localStorage);
        const url = new URL(window.location.href);
        url.searchParams.delete("start");
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
        setShown(true);
        return;
      }
      setShown(startShown(window.localStorage, search));
    } catch {
      setShown(true);
    }
  }, []);
  if (!shown) return null;
  function dismiss() {
    try {
      dismissStart(window.localStorage);
    } catch {
      // Hidden for now even if the browser will not remember it.
    }
    setShown(false);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("#side input, #side select, #side textarea")?.focus());
  }
  return (
    <div className="paper note pin start" role="region" aria-label="Start here">
      <button type="button" className="x" aria-label="Dismiss Start here" onClick={dismiss}>
        ✕
      </button>
      <h2>Start here</h2>
      <ol>
        <li>
          <a href="/add">Add a talk.</a> Drop a deck or paste a draft. Your stories stay word for word.
        </li>
        <li>
          <a href="/">Build a talk.</a> Fill in the invite. Calliope picks from your own stories and flags the gaps.
        </li>
        <li>
          <a href="/memory/log">Log how it went.</a> Rate each story, so the next build gets smarter.
        </li>
      </ol>
      {mode === "demo" ? <small>You're looking at Dana, a sample speaker. Try anything. What you save stays in this browser.</small> : null}
    </div>
  );
}
