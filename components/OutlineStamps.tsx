// Job: The Save this outline and Copy as script stamps, their confirm dialog, the clipboard and download paths, and their notes.
'use client';
import { useState } from "react";
import { realDate } from "../lib/backfill.js";
import { saveOutline } from "../lib/demo-store.js";
import { downloadName, scriptText } from "../lib/script-text.js";
import { sampleData } from "../lib/ui/demo";
import { accountSaveMessage, postSave, saveLine, SAVED_LINE } from "../lib/save-client.js";
import ConfirmDialog from "./ConfirmDialog";
import { useMode } from "./ModeProvider";
import type { DisplayRow } from "./OutlineCard";

type Props = {
  rows: DisplayRow[];
  gaps: string[];
  invite: { event: string; minutes: number; audience: string; timeOfDay: string; notes: string; onlyTalkId?: string };
  data: any;
  savedOutlineId?: string | null;
  onAnnounce: (text: string) => void;
};

const SAVE_ERRORS: Record<string, string> = {
  STORAGE: "This browser would not let us save. Nothing was changed.",
  UNREADABLE: "Your earlier saved talks could not be read. Use Clear what I added on the Add a talk screen, then save again.",
  INVALID: "Something in this outline did not check out, so nothing was saved.",
  NO_OUTLINE: "There is nothing to save yet.",
};

export default function OutlineStamps({ rows, gaps, invite, data, savedOutlineId = null, onAnnounce }: Props) {
  const [confirm, setConfirm] = useState(false);
  const { mode } = useMode();
  const [eventDate, setEventDate] = useState("");
  const [dateError, setDateError] = useState("");
  const [outlineId, setOutlineId] = useState<string | null>(savedOutlineId);
  const [message, setMessage] = useState("");
  const [note, setNote] = useState<{ text: string; blocked: boolean } | null>(null);
  const total = rows.reduce((sum, r) => sum + r.minutes, 0);

  const script = () => {
    const textOf = new Map<string, string>((data.segments as Array<{ id: string; text: string }>).map((s) => [s.id, s.text]));
    return scriptText({ invite, rows: rows.map((r) => ({ title: r.title, minutes: r.minutes, text: textOf.get(r.segmentId) ?? "", why: r.why })), gaps, total, minutes: invite.minutes });
  };
  async function copy() {
    try {
      await navigator.clipboard.writeText(script());
      setNote({ text: "Copied. Paste it into your notes or slide tool. Gaps say To write.", blocked: false });
      onAnnounce("Copied. Paste it into your notes or slide tool. Gaps say To write.");
    } catch {
      setNote({ text: "Your browser would not let us copy. Use the download below.", blocked: true });
      onAnnounce("Your browser would not let us copy. Use the download below.");
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-download]")?.focus());
    }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([script()], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = downloadName(invite.event);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    setNote({ text: `Downloaded ${link.download}.`, blocked: false });
  }
  async function save() {
    const date = eventDate.trim();
    if (date !== "" && !realDate(date)) {
      setDateError("That is not a real date.");
      return;
    }
    setDateError("");
    setConfirm(false);
    if (mode === "account") {
      const sent = await postSave("outline", { invite, rows: rows.map((r) => ({ segmentId: r.segmentId, minutes: r.minutes, why: r.why })), gaps, eventDate: date === "" ? null : date });
      if (!sent.ok) {
        setMessage(accountSaveMessage(sent.code) ?? SAVE_ERRORS[sent.code] ?? SAVE_ERRORS.INVALID);
        return;
      }
      setOutlineId(sent.ids.outlineId);
      setMessage(SAVED_LINE.account);
      onAnnounce(SAVED_LINE.account);
      return;
    }
    const result = saveOutline({ storage: window.localStorage, fixture: sampleData, invite, rows, gaps, eventDate: date === "" ? null : date });
    if (!result.ok) {
      setMessage(SAVE_ERRORS[result.code] ?? SAVE_ERRORS.INVALID);
      return;
    }
    setOutlineId(result.outlineId);
    setMessage(SAVED_LINE.demo);
    onAnnounce(SAVED_LINE.demo);
  }
  return (
    <>
      <button type="button" className="stamp" id="save" onClick={() => setConfirm(true)}>
        Save this outline
      </button>
      <div className="copywrap">
        <button type="button" className="stamp copy" onClick={copy}>
          Copy as script
        </button>
        <button type="button" className="linkish" data-download onClick={download}>
          or download .md
        </button>
      </div>
      {outlineId ? (
        <a className="stamp" href={`/memory/log?outline=${encodeURIComponent(outlineId)}`}>
          How did it go?
        </a>
      ) : null}
      {note ? <div className="tag" role="status">{note.text}</div> : null}
      <div id="message" role="status">{message}</div>
      <ConfirmDialog open={confirm} title="Save this outline?" confirmLabel="Save" onConfirm={save} onCancel={() => setConfirm(false)}>
        <label className="field">
          <span>Date of the event (optional)</span>
          <input type="date" value={eventDate} aria-invalid={dateError ? true : undefined} aria-describedby={dateError ? "event-date-error" : undefined} onChange={(e) => setEventDate(e.target.value)} />
          {dateError ? <span className="flag" id="event-date-error">{dateError}</span> : null}
        </label>
        <p>
          Save this outline of {rows.length} {rows.length === 1 ? "segment" : "segments"} ({total} min) for {invite.event}?
        </p>
        <p>{saveLine(mode)}</p>
      </ConfirmDialog>
    </>
  );
}
