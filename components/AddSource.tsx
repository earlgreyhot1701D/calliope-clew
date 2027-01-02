// Job: The Add a source form on a segment's back card: title, URL or citation, date checked, a confirm, and a browser-only save.
'use client';
import { useRef, useState } from "react";
import { realDate } from "../lib/backfill.js";
import { saveSource, todayIso } from "../lib/demo-store.js";
import { chars } from "../contract/limits.js";
import { sampleData } from "../lib/ui/demo";
import { accountSaveMessage, postSave, saveLine } from "../lib/save-client.js";
import ConfirmDialog from "./ConfirmDialog";
import { useMode } from "./ModeProvider";
const SAVE_ERRORS: Record<string, string> = {
  STORAGE: "This browser would not let us save. Nothing was changed.",
  UNREADABLE: "Your earlier saved talks could not be read. Use Clear what I added on the Add a talk screen, then save again.",
  INVALID: "Something in this source did not check out, so nothing was saved.",
  UNKNOWN_SEGMENT: "We could not find this segment, so nothing was saved.",
};
type Props = { segmentId: string; segmentTitle: string; onChanged: () => void };
export default function AddSource({ segmentId, segmentTitle, onChanged }: Props) {
  const [open, setOpen] = useState(false);
  const { mode } = useMode();
  const [title, setTitle] = useState("");
  const [citation, setCitation] = useState("");
  const [checkedOn, setCheckedOn] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const opener = useRef<HTMLButtonElement>(null);
  function show() {
    setCheckedOn(todayIso());
    setMessage("");
    setOpen(true);
  }
  function close() {
    setOpen(false);
    setErrors({});
    requestAnimationFrame(() => opener.current?.focus());
  }
  function press() {
    const found: Record<string, string> = {};
    const t = title.trim();
    const c = citation.trim();
    if (t === "") found.title = "Add a title.";
    else if (chars(t) > 60) found.title = "The title is 60 characters at most.";
    if (c === "") found.citation = "Add a URL or a citation.";
    else if (chars(c) > 280) found.citation = "The citation is 280 characters at most.";
    if (!realDate(checkedOn.trim())) found.checkedOn = "That is not a real date.";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      requestAnimationFrame(() => document.getElementById(`source-${first}`)?.focus());
      return;
    }
    setConfirm(true);
  }
  async function save() {
    setConfirm(false);
    if (mode === "account") {
      const sent = await postSave("source", { segmentId, title, citation, checkedOn: checkedOn.trim() });
      if (!sent.ok) {
        setMessage(accountSaveMessage(sent.code) ?? SAVE_ERRORS[sent.code] ?? SAVE_ERRORS.INVALID);
        return;
      }
      setTitle("");
      setCitation("");
      setMessage("Source saved to your account.");
      close();
      onChanged();
      return;
    }
    const result = saveSource({ storage: window.localStorage, fixture: sampleData, segmentId, title, citation, checkedOn: checkedOn.trim() });
    if (!result.ok) {
      setMessage(SAVE_ERRORS[result.code] ?? SAVE_ERRORS.INVALID);
      return;
    }
    setTitle("");
    setCitation("");
    setMessage("Source saved in this browser. Nothing left your device.");
    close();
    onChanged();
  }
  const field = (key: string, label: string, input: React.ReactNode) => (
    <label className="field">
      <span>{label}</span>
      {input}
      {errors[key] ? <span className="flag" id={`source-${key}-error`}>{errors[key]}</span> : null}
    </label>
  );
  const bind = (key: string) => ({ id: `source-${key}`, "aria-invalid": errors[key] ? true : undefined, "aria-describedby": errors[key] ? `source-${key}-error` : undefined });
  return (
    <>
      {open ? (
        <div>
          {field("title", "Title", <input {...bind("title")} value={title} onChange={(e) => setTitle(e.target.value)} />)}
          {field("citation", "URL or citation", <input {...bind("citation")} value={citation} onChange={(e) => setCitation(e.target.value)} />)}
          {field("checkedOn", "Date checked", <input {...bind("checkedOn")} type="date" value={checkedOn} onChange={(e) => setCheckedOn(e.target.value)} />)}
          <div className="line">
            <button type="button" onClick={close}>Cancel</button>
            <button type="button" className="stamp" onClick={press}>Save source</button>
          </div>
        </div>
      ) : (
        <button type="button" ref={opener} aria-expanded={false} onClick={show}>
          Add a source
        </button>
      )}
      <div role="status">{message}</div>
      <ConfirmDialog open={confirm} title="Save this source?" confirmLabel="Save" onConfirm={save} onCancel={() => setConfirm(false)}>
        <p>Save this source for {segmentTitle}?</p>
        <p>{saveLine(mode)}</p>
      </ConfirmDialog>
    </>
  );
}
