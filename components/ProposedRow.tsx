// Job: One proposed segment card: title, minutes, the word-for-word source line and the Rename, Merge, Split, Read full text and Minutes controls.
'use client';
import { useId, useState } from "react";
import { cutTitle, sourceLabel, textOf, type Draft } from "../lib/segments.js";

export type Par = { id: string; versionId: string; index: number; text: string; origin: string; kind: string };
type Props = {
  number: number;
  draft: Draft;
  paragraphs: Par[];
  isLast: boolean;
  onRename: (title: string) => string | null;
  onMinutes: (minutes: number) => string | null;
  onMerge: () => void;
  onSplit: (k: number) => void;
};

const origin = (p: Par) => (p.origin === "draft" ? `Draft paragraph ${p.index + 1}` : `Slide ${p.origin.slice(6)}`);

export default function ProposedRow({ number, draft, paragraphs, isLast, onRename, onMinutes, onMerge, onSplit }: Props) {
  const [panel, setPanel] = useState<"none" | "rename" | "split" | "minutes" | "full">("none");
  const [value, setValue] = useState("");
  const [splitAt, setSplitAt] = useState(1);
  const [problem, setProblem] = useState<string | null>(null);
  const id = useId();
  const own = draft.paragraphIds.map((pid) => paragraphs.find((p) => p.id === pid)).filter((p): p is Par => Boolean(p));
  const canSplit = own.length > 1;
  const open = (next: typeof panel, start = "") => {
    setProblem(null);
    setValue(start);
    setPanel(panel === next ? "none" : next);
  };
  const toggleFull = () => setPanel(panel === "full" ? "none" : "full");
  return (
    <div className="paper row">
      <a
        href={`#${id}-full`}
        onClick={(event) => {
          event.preventDefault();
          toggleFull();
        }}
      >
        <b className="num">{number}.</b>
        <strong>{draft.title}</strong>
      </a>
      <span aria-hidden="true"></span>
      <span>{draft.minutes} min</span>
      <small>
        <button type="button" className="src" aria-expanded={panel === "full"} aria-controls={`${id}-full`} onClick={toggleFull}>
          Word for word from {sourceLabel(own)}
        </button>
      </small>
      <div className="ctl">
        <button type="button" aria-expanded={panel === "rename"} onClick={() => open("rename", draft.title)}>
          Rename
        </button>
        <button type="button" disabled={isLast} onClick={onMerge} aria-describedby={isLast ? `${id}-last` : undefined}>
          Merge with next
        </button>
        <button type="button" disabled={!canSplit} aria-expanded={panel === "split"} aria-describedby={canSplit ? undefined : `${id}-one`} onClick={() => { setSplitAt(1); open("split"); }}>
          Split here
        </button>
        <button type="button" aria-expanded={panel === "full"} aria-controls={`${id}-full`} onClick={toggleFull}>
          Read full text
        </button>
        <button type="button" aria-expanded={panel === "minutes"} onClick={() => open("minutes", String(draft.minutes))}>
          Minutes
        </button>
      </div>
      {isLast ? <small className="sr" id={`${id}-last`}>This is the last segment, so there is nothing to merge with.</small> : null}
      {canSplit ? null : <small id={`${id}-one`} className="flag">One paragraph cannot be split.</small>}
      {panel === "rename" || panel === "minutes" ? (
        <form
          className="rowx"
          style={{ gridColumn: "1 / -1" }}
          onSubmit={(event) => {
            event.preventDefault();
            const message = panel === "rename" ? onRename(value) : onMinutes(Number(value));
            setProblem(message);
            if (!message) setPanel("none");
          }}
        >
          <label className="field">
            <span>{panel === "rename" ? "Segment title" : "Minutes"}</span>
            <input value={value} onChange={(event) => setValue(event.target.value)} inputMode={panel === "minutes" ? "numeric" : undefined} aria-invalid={problem ? true : undefined} />
          </label>
          <button type="submit">Save</button>
          {problem ? <small className="flag" role="alert" style={{ gridColumn: "1 / -1" }}>{problem}</small> : null}
        </form>
      ) : null}
      {panel === "split" ? (
        <form
          className="rowx"
          style={{ gridColumn: "1 / -1" }}
          onSubmit={(event) => {
            event.preventDefault();
            onSplit(splitAt);
            setPanel("none");
          }}
        >
          <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
            <legend>Split after which paragraph?</legend>
            {own.slice(0, -1).map((p, i) => (
              <label key={p.id} style={{ display: "block" }}>
                <input type="radio" name={`${id}-split`} checked={splitAt === i + 1} onChange={() => setSplitAt(i + 1)} />
                After {origin(p).toLowerCase()}: {cutTitle(p.text).slice(0, 40)}
              </label>
            ))}
          </fieldset>
          <button type="submit">Split</button>
        </form>
      ) : null}
      {panel === "full" ? (
        <div className="full" id={`${id}-full`}>
          {own.map((p) => (
            <p key={p.id}>
              <b>{origin(p)}.</b> {p.text}
            </p>
          ))}
          <small className="sr">{textOf(draft, new Map(paragraphs.map((p) => [p.id, p]))).length} characters</small>
        </div>
      ) : null}
    </div>
  );
}
