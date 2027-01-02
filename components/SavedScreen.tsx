// Job: Draw the Memory or a Segment from the sample plus this browser's saved talks; starts from the server's sample and swaps once it has looked.
'use client';
import { useEffect, useState } from "react";
import { loadSaved } from "../lib/ui/demo";
import type { Model } from "../lib/ui/model";
import EmptyState from "./EmptyState";
import MemoryScreen from "./MemoryScreen";
import ReturnNudge from "./ReturnNudge";
import SegmentScreen from "./SegmentScreen";

type Props = { screen: "memory" | "segment"; initial: Model | null; id?: string };

export default function SavedScreen({ screen, initial, id = "" }: Props) {
  const [model, setModel] = useState<Model | null>(initial);
  const [notice, setNotice] = useState<string | null>(null);
  const [looked, setLooked] = useState(false);
  useEffect(() => {
    try {
      const saved = loadSaved(window.localStorage);
      if (saved.result.ok) setModel(saved.result.model);
      setNotice(saved.notice);
    } catch {
      // The browser refused storage: keep the sample and say nothing more than the sample shows.
    }
    setLooked(true);
  }, []);
  // A save on a segment (a new source) asks for the model to be built again from what this browser now holds.
  const refresh = () => {
    try {
      const saved = loadSaved(window.localStorage);
      if (saved.result.ok) setModel(saved.result.model);
    } catch {
      // Keep what is on screen.
    }
  };
  const banner = notice ? (
    <div className="tag" role="status">
      {notice}
    </div>
  ) : null;
  if (screen === "memory") {
    return (
      <>
        {banner}
        <ReturnNudge />
        {model ? <MemoryScreen model={model} /> : <EmptyState kind="error" />}
      </>
    );
  }
  if (model?.segments[id]) {
    return (
      <>
        {banner}
        <SegmentScreen model={model} id={id} onChanged={refresh} />
      </>
    );
  }
  return (
    <main>
      <section>
        <h1>Segments</h1>
        {looked ? <EmptyState kind="not-found" /> : <div className="paper pin" role="status"><p>Looking for that segment...</p></div>}
      </section>
    </main>
  );
}
