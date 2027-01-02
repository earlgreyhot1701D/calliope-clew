// Job: Draw the Memory or a Segment: the sample plus this browser's saves in demo mode, or the signed-in speaker's data the server drew.
'use client';
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loadSaved } from "../lib/ui/demo";
import type { Model } from "../lib/ui/model";
import EmptyState from "./EmptyState";
import { useMode } from "./ModeProvider";
import MemoryScreen from "./MemoryScreen";
import ReturnNudge from "./ReturnNudge";
import SegmentScreen from "./SegmentScreen";

type Props = { screen: "memory" | "segment"; initial: Model | null; id?: string };

export default function SavedScreen({ screen, initial, id = "" }: Props) {
  const [model, setModel] = useState<Model | null>(initial);
  const [notice, setNotice] = useState<string | null>(null);
  const [looked, setLooked] = useState(false);
  const { mode } = useMode();
  const router = useRouter();
  // Signed in, the server drew the speaker's own data; a refresh after a save brings a new one.
  useEffect(() => {
    if (mode === "account") setModel(initial);
  }, [mode, initial]);
  useEffect(() => {
    if (mode === "account") {
      setLooked(true);
      return;
    }
    try {
      const saved = loadSaved(window.localStorage);
      if (saved.result.ok) setModel(saved.result.model);
      setNotice(saved.notice);
    } catch {
      // The browser refused storage: keep the sample and say nothing more than the sample shows.
    }
    setLooked(true);
  }, [mode]);
  // A save on a segment (a new source) asks for the model to be built again from what this browser now holds.
  const refresh = () => {
    if (mode === "account") {
      router.refresh();
      return;
    }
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
        {model ? <MemoryScreen model={model} onChanged={refresh} /> : <EmptyState kind="error" />}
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
