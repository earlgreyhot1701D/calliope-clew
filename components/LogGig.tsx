// Job: The Log a gig screen, new or an edit: the form, its checks, the confirm dialog, and the save to this browser or the account.
'use client';
import { useEffect, useMemo, useState } from "react";
import { blankForm, checkGigForm, formFromGig, formFromOutline, formSegments, otherTalkPicks, setStar, setTalk, setUsed, type GigForm } from "../lib/gig-form.js";
import { loadMerged, saveGig, todayIso, updateGig } from "../lib/demo-store.js";
import { shortDate, stubNumber } from "../lib/ui/dates";
import { sampleData } from "../lib/ui/demo";
import type { GigView } from "../lib/ui/model";
import ConfirmDialog from "./ConfirmDialog";
import LogGigRows from "./LogGigRows";
import TallyPick from "./TallyPick";
import { accountSaveMessage, postSave, saveLine, SAVED_LINE } from "../lib/save-client.js";
import { useMode } from "./ModeProvider";
import Ticket from "./Ticket";
const SAVE_ERRORS: Record<string, string> = {
  STORAGE: "This browser would not let us save. Nothing was changed.",
  UNREADABLE: "Your earlier saved talks could not be read. Use Clear what I added on the Add a talk screen, then save again.",
  INVALID: "Something in this gig did not check out, so nothing was saved.",
  SAMPLE_GIG: "Sample gigs stay as they are in the demo. Nothing was changed.",
  GIG_NOT_FOUND: "We could not find that gig, so nothing was changed.",
  UNKNOWN_OUTLINE: "We could not find the outline this gig came from, so nothing was saved.",
};
type Done = { firstSegment: string | null };
function versionLabel(data: any, talk: { id: string; title: string }): string {
  const numbers = (data.versions as Array<{ talkId: string; number: number }>).filter((v) => v.talkId === talk.id).map((v) => v.number);
  return numbers.length > 0 ? `${talk.title} (version ${Math.max(...numbers)})` : talk.title;
}
export default function LogGig() {
  const { mode, data: accountData } = useMode();
  const start = mode === "account" && accountData ? accountData : sampleData;
  const [data, setData] = useState<any>(start);
  const [form, setForm] = useState<GigForm>(() => blankForm(start));
  const [today, setToday] = useState("");
  const [unknownOutline, setUnknownOutline] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [unknownGig, setUnknownGig] = useState(false);
  useEffect(() => {
    try {
      // Signed in, the speaker's own data from the server; in demo mode, the sample plus this browser's saves.
      const merged = mode === "account" && accountData ? accountData : loadMerged(sampleData, window.localStorage).data;
      setData(merged);
      setToday(todayIso());
      const params = new URLSearchParams(window.location.search);
      const gigId = params.get("gig");
      if (gigId) {
        // A sample gig stays as it is in the demo; only this browser's gigs (or, signed in, the speaker's own) can change.
        const fromGig = mode === "demo" && sampleData.gigs.some((g: { id: string }) => g.id === gigId) ? null : formFromGig(merged, gigId);
        setForm(fromGig ?? blankForm(merged));
        setEditId(fromGig ? gigId : null);
        setUnknownGig(!fromGig);
        return;
      }
      const id = params.get("outline");
      const fromOutline = id ? formFromOutline(merged, id) : null;
      setForm(fromOutline ?? blankForm(merged));
      setUnknownOutline(Boolean(id) && !fromOutline);
    } catch {
      setMessage("This browser would not let us read your saved talks, so the sample speaker is shown.");
    }
  }, []);
  const checked = useMemo(() => checkGigForm(form, data, today || "0000-00-00"), [form, data, today]);
  const segments = formSegments(data, form) as Array<{ id: string; title: string }>;
  const set = (patch: Partial<GigForm>) => setForm((f) => ({ ...f, ...patch }));
  const usedCount = checked.ok ? checked.ratings.length : Object.keys(form.used).length;
  const preview: GigView = {
    id: "preview",
    venue: form.venue.trim() || "Venue",
    date: form.date,
    dateText: form.date ? shortDate(form.date) : "Date",
    minutes: /^\d+$/.test(form.minutes.trim()) ? Number(form.minutes) : null,
    audience: form.audience.trim() || null,
    note: form.note.trim(),
    mark: form.rating,
    stub: stubNumber(data.gigs.length + 1),
  };
  function press() {
    setMessage("");
    setErrors(checked.errors);
    if (!checked.ok) {
      const first = ["venue", "date", "minutes", "audience", "talk", "rating", "note"].find((k) => checked.errors[k]);
      requestAnimationFrame(() => document.getElementById(`gig-${first}`)?.focus());
      return;
    }
    setConfirm(true);
  }
  async function save() {
    setConfirm(false);
    if (!checked.ok || !checked.gig) return;
    if (mode === "account") {
      const sent = await postSave("gig", editId ? { id: editId, gig: checked.gig, ratings: checked.ratings } : { gig: checked.gig, ratings: checked.ratings });
      if (!sent.ok) {
        setMessage(accountSaveMessage(sent.code) ?? SAVE_ERRORS[sent.code] ?? SAVE_ERRORS.INVALID);
        return;
      }
      setDone({ firstSegment: checked.ratings[0]?.segmentId ?? null });
      requestAnimationFrame(() => document.getElementById("gig-done")?.focus());
      return;
    }
    const result = editId ? updateGig({ storage: window.localStorage, fixture: sampleData, id: editId, gig: checked.gig, ratings: checked.ratings }) : saveGig({ storage: window.localStorage, fixture: sampleData, gig: checked.gig, ratings: checked.ratings });
    if (!result.ok) {
      setMessage(SAVE_ERRORS[result.code] ?? SAVE_ERRORS.INVALID);
      return;
    }
    setDone({ firstSegment: checked.ratings[0]?.segmentId ?? null });
    requestAnimationFrame(() => document.getElementById("gig-done")?.focus());
  }
  const field = (key: string, label: string, input: React.ReactNode) => (
    <label className="field">
      <span>{label}</span>
      {input}
      {errors[key] ? <span className="flag" id={`gig-${key}-error`}>{errors[key]}</span> : null}
    </label>
  );
  const bind = (key: string) => ({ id: `gig-${key}`, "aria-invalid": errors[key] ? true : undefined, "aria-describedby": errors[key] ? `gig-${key}-error` : undefined });
  return (
    <main>
      <aside>
        <Ticket gig={preview} />
        <div className="paper pin">
          <p>Logged gigs pin to the string in The Memory, newest first.</p>
        </div>
      </aside>
      <section>
        <h1>{editId ? "Edit a gig" : "Log a gig"}</h1>
        {unknownGig ? <div className="tag" role="alert">We could not find that gig, or it is a sample gig. Here is a blank form.</div> : null}
        {unknownOutline ? <div className="tag" role="alert">We could not find that outline. Here is a blank form.</div> : null}
        {done ? (
          <div className="paper pin" role="status">
            <h2 id="gig-done" tabIndex={-1}>Pinned.</h2>
            <p>{mode === "account" ? SAVED_LINE.account : SAVED_LINE.demo}</p>
            <p>
              <a href="/memory">The Memory</a> · <a href={done.firstSegment ? `/segments/${done.firstSegment}` : "/segments"}>The gig's segments</a>
            </p>
          </div>
        ) : (
          <>
            <div className="paper pin">
              <div className="twocol">
                {field("venue", "Venue", <input {...bind("venue")} value={form.venue} autoComplete="off" onChange={(e) => set({ venue: e.target.value })} />)}
                {field("date", "Date", <input {...bind("date")} type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} />)}
                {field("minutes", "Minutes", <input {...bind("minutes")} inputMode="numeric" value={form.minutes} onChange={(e) => set({ minutes: e.target.value })} />)}
                {field("audience", "Audience", <input {...bind("audience")} value={form.audience} onChange={(e) => set({ audience: e.target.value })} />)}
              </div>
              {checked.futureNote ? <p className="flag" role="status">{checked.futureNote}</p> : null}
              {field(
                "talk",
                "Talk and version",
                <select {...bind("talk")} value={form.talkId} onChange={(e) => setForm((f) => setTalk(f, data, e.target.value))}>
                  {(data.talks as Array<{ id: string; title: string }>).map((t) => (
                    <option key={t.id} value={t.id}>{versionLabel(data, t)}</option>
                  ))}
                </select>,
              )}
            </div>
            <div className="paper">
              <h2>How did it land?</h2>
              <TallyPick label="Rating for the whole gig" value={form.rating} onPick={(n) => set({ rating: form.rating === n ? null : n })} />
              {errors.rating ? <p className="flag">{errors.rating}</p> : null}
              {field("note", "One line you want to remember", <input {...bind("note")} value={form.note} onChange={(e) => set({ note: e.target.value })} />)}
            </div>
            <LogGigRows
              segments={segments}
              otherPicks={otherTalkPicks(data, form)}
              form={form}
              onStar={(id, n) => setForm((f) => setStar(f, id, n))}
              onUsed={(id, used) => setForm((f) => setUsed(f, id, used))}
            />
            <div id="actions">
              <span></span>
              <button type="button" className="stamp" onClick={press}>
                Pin it to the memory
              </button>
            </div>
            {Object.keys(errors).length > 0 ? <div className="tag" role="alert">Fix the marked fields, then press Pin it again.</div> : null}
            <div id="message" role="status">{message}</div>
          </>
        )}
      </section>
      <ConfirmDialog open={confirm} title={editId ? "Save the changes?" : "Save this gig?"} confirmLabel="Save" onConfirm={save} onCancel={() => setConfirm(false)}>
        <p>
          {editId ? "Save the changes to the gig" : "Save this gig"} at {form.venue.trim()} on {shortDate(form.date.trim())}, with {usedCount} {usedCount === 1 ? "segment" : "segments"}?
        </p>
        <p>{saveLine(mode)}</p>
      </ConfirmDialog>
    </main>
  );
}
