// Job: The What changed screen: a word-by-word diff of one segment between two versions, and a list of the other segments.
'use client';
import { useEffect, useState } from "react";
import { loadMerged } from "../lib/demo-store.js";
import { whatChanged } from "../lib/version-match.js";
import { sampleData } from "../lib/ui/demo";
import { useMode } from "./ModeProvider";

type Seg = { id: string; title: string; text: string; retired: boolean };
type Run = { op: "keep" | "add" | "del"; text: string };
type Pair = { old: Seg; new: Seg; by: string; summary: { same: boolean; addedLines: number; removedLines: number }; diff: { runs: Run[]; coarse: boolean } };
export type Changes =
  | { status: "no-talk" }
  | { status: "one-version"; talkTitle: string }
  | { status: "ok"; talkTitle: string; fromNumber: number; toNumber: number; pairs: Pair[]; added: Seg[]; removed: Seg[] };

const ADDED = { textDecoration: "none", background: "linear-gradient(transparent 60%,#f3b39f 60%)" } as const;
const REMOVED = { textDecoration: "line-through 2px #ac2d19" } as const;
const lines = (n: number) => `${n} ${n === 1 ? "line" : "lines"}`;

function Summary({ pair }: { pair: Pair }) {
  const { same, addedLines, removedLines } = pair.summary;
  if (same) return <>unchanged</>;
  if (addedLines === 0 && removedLines === 0) return <>words changed</>;
  return (
    <>
      {addedLines > 0 ? <ins style={ADDED}>{lines(addedLines)} added</ins> : null}
      {addedLines > 0 && removedLines > 0 ? " · " : null}
      {removedLines > 0 ? <del style={REMOVED}>{lines(removedLines)} removed</del> : null}
    </>
  );
}

export default function WhatChanged({ talkId, initial }: { talkId: string; initial: Changes | null }) {
  const [result, setResult] = useState<Changes | null>(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [looked, setLooked] = useState(false);
  const { mode, data } = useMode();
  useEffect(() => {
    // Signed in, the speaker's own data comes from the server; in demo mode, the sample plus this browser's saves.
    try {
      const params = new URLSearchParams(window.location.search);
      const to = Number(params.get("to"));
      const base = mode === "account" ? data : loadMerged(sampleData, window.localStorage).data;
      if (base) setResult(whatChanged(base, talkId, Number.isInteger(to) && to > 0 ? to : undefined) as Changes);
      setSelected(params.get("segment"));
    } catch {
      // Keep what the server drew.
    }
    setLooked(true);
  }, [talkId, mode, data]);

  let body;
  if (!result) {
    body = <div className="paper pin" role="status"><p>{looked ? "We could not find that talk." : "Looking for that talk..."}</p></div>;
  } else if (result.status === "no-talk") {
    body = (
      <div className="paper pin" role="status">
        <h2>We could not find that talk.</h2>
        <p><a href="/add">Add a talk</a></p>
      </div>
    );
  } else if (result.status === "one-version") {
    body = (
      <div className="paper pin" role="status">
        <h2>{result.talkTitle}</h2>
        <p>This talk has one version so far. Add another version to see what changed.</p>
        <p><a href="/add">Add a talk</a></p>
      </div>
    );
  } else {
    const main = result.pairs.find((p) => p.new.id === selected) ?? result.pairs.find((p) => !p.summary.same) ?? result.pairs[0] ?? null;
    const others = result.pairs.filter((p) => p !== main);
    body = (
      <>
        {main ? (
          <>
            <h1>{main.new.title}</h1>
            <article className="paper pin diff">
              {main.diff.runs.map((run, i) => {
                const space = i > 0 && !run.text.startsWith("\n") ? " " : "";
                if (run.op === "keep") return <span key={i}>{space}{run.text}</span>;
                const Tag = run.op === "add" ? "ins" : "del";
                return (
                  <span key={i}>
                    {space}
                    <Tag>
                      <span className="sr">{run.op === "add" ? "added: " : "removed: "}</span>
                      {run.text}
                    </Tag>
                  </span>
                );
              })}
              {main.diff.coarse ? <p className="flag">Too long to compare word by word, so the whole text shows as removed, then added.</p> : null}
            </article>
          </>
        ) : (
          <>
            <h1>{result.talkTitle}</h1>
            <div className="paper pin" role="status">
              <p>No segment kept enough of its words to compare. Each one shows below as added or removed.</p>
            </div>
          </>
        )}
        <div className="paper">
          <h2>Other segments</h2>
          {others.map((pair) => (
            <div className="entry" key={pair.new.id}>
              <span>
                <a href={`/changes/${encodeURIComponent(talkId)}?to=${result.toNumber}&segment=${encodeURIComponent(pair.new.id)}`}>{pair.new.title}</a> ·{pair.summary.same ? " unchanged" : ""}
              </span>
              {pair.summary.same ? null : <Summary pair={pair} />}
            </div>
          ))}
          {result.added.map((s) => (
            <div className="entry" key={s.id}>
              {s.title} · <ins style={ADDED}>added in version {result.toNumber}</ins>
            </div>
          ))}
          {result.removed.map((s) => (
            <div className="entry" key={s.id}>
              {s.title}{s.retired ? " (retired)" : ""} · <del style={REMOVED}>removed in version {result.toNumber}</del>
            </div>
          ))}
          {others.length + result.added.length + result.removed.length === 0 ? <p>No other segments.</p> : null}
        </div>
      </>
    );
  }
  const ok = result && result.status === "ok" ? result : null;
  return (
    <main>
      <aside>
        <div className="paper note pin">
          <h2>What changed</h2>
          {ok ? <p>Version {ok.fromNumber} to version {ok.toNumber}</p> : null}
          {result && result.status !== "no-talk" ? <p>{result.talkTitle}</p> : null}
        </div>
        <div className="paper pin">
          <div className="legend">
            <span><ins style={ADDED}>added</ins></span>
            <span><del style={REMOVED}>removed</del></span>
            <span>unchanged</span>
          </div>
          <p>Compared word by word. No AI.</p>
        </div>
      </aside>
      <section>{body}</section>
    </main>
  );
}
