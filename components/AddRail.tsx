// Job: The left rail of Add a talk: the title note, the drop card for a .pptx and the paste card for a draft.
'use client';
import { useState, type DragEvent } from "react";

type Props = {
  title: string;
  onTitle: (title: string) => void;
  versionLine: string;
  deckName: string | null;
  deckSlides: number;
  deckError: string | null;
  onDeck: (file: File | null | undefined) => void;
  draftText: string;
  onDraftText: (text: string) => void;
  onSampleDraft: () => void;
  onDraftFile: (file: File | null | undefined) => void;
  draftCount: number;
  draftError: string | null;
  draftChars: number;
};

export default function AddRail(props: Props) {
  const [over, setOver] = useState(false);
  const drop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setOver(false);
    props.onDeck(event.dataTransfer.files[0]);
  };
  return (
    <aside>
      <div className="paper note pin">
        <h2>Add a talk</h2>
        <label className="field">
          <span>Talk title</span>
          <input value={props.title} maxLength={200} onChange={(event) => props.onTitle(event.target.value)} aria-describedby="version-line" />
        </label>
        <p id="version-line">{props.versionLine}</p>
      </div>
      <label
        className="paper pin drop"
        style={over ? { background: "#fff1d6" } : undefined}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <strong>Drop your deck</strong>
        <p>Any slide file saved as .pptx</p>
        <input
          className="sr"
          type="file"
          accept=".pptx"
          onChange={(event) => {
            props.onDeck(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        {props.deckName ? <p className="ok">{props.deckName}: {props.deckSlides} slides read</p> : null}
        {props.deckError ? <p className="flag" role="alert">{props.deckError}</p> : null}
        <p>The file stays on your device. Only the text is kept.</p>
      </label>
      <div className="paper pin">
        <strong>Paste your draft</strong>
        <textarea rows={5} aria-label="Paste your draft" value={props.draftText} onChange={(event) => props.onDraftText(event.target.value)} />
        <p>{props.draftChars.toLocaleString("en-US")} of 100,000 characters</p>
        {props.draftCount > 0 ? <p className="ok">{props.draftCount} paragraphs read</p> : null}
        {props.draftError ? <p className="flag" role="alert">{props.draftError}</p> : null}
        <button type="button" className="linkish" onClick={props.onSampleDraft}>
          Try the sample draft
        </button>
        <label className="linkish">
          or choose a .md file
          <input
            className="sr"
            type="file"
            accept=".md,.markdown,.txt,text/markdown,text/plain"
            onChange={(event) => {
              props.onDraftFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
      </div>
    </aside>
  );
}
