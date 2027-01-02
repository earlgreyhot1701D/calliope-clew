// Job: The Memory's search note, filters, count tape and the gig stubs, filtered in the browser, with Edit and Delete on the gigs the speaker may change.
'use client';
import { useEffect, useState } from "react";
import { deleteGig, loadAdditions } from "../lib/demo-store.js";
import { accountSaveMessage, postSave } from "../lib/save-client.js";
import { sampleData } from "../lib/ui/demo";
import { matchesDate } from "../lib/memory-filter.js";
import type { GigView } from "../lib/ui/model";
import ConfirmDialog from "./ConfirmDialog";
import { useMode } from "./ModeProvider";
import Ticket from "./Ticket";

type Props = { gigs: GigView[]; dateOptions: Array<{ value: string; label: string }>; audienceOptions: string[]; onChanged?: () => void };
const DELETE_ERRORS: Record<string, string> = {
  SAMPLE_GIG: "Sample gigs stay as they are in the demo. Nothing was changed.",
  GIG_NOT_FOUND: "We could not find that gig, so nothing was changed.",
  STORAGE: "This browser would not let us save. Nothing was changed.",
};
export default function MemoryBoard({ gigs, dateOptions, audienceOptions, onChanged = () => {} }: Props) {
  const { mode } = useMode();
  // Signed in, every gig is the speaker's own. In the demo, only the gigs this browser added can change.
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<GigView | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    if (mode === "account") return;
    try {
      setMine(new Set(((loadAdditions(window.localStorage).additions as any).gigs as Array<{ id: string }>).map((g) => g.id)));
    } catch {
      setMine(new Set());
    }
  }, [mode, gigs]);
  const canChange = (id: string) => mode === "account" || mine.has(id);
  const isSample = (id: string) => mode === "demo" && sampleData.gigs.some((g: { id: string }) => g.id === id);
  async function confirmDelete() {
    const gig = pending;
    setPending(null);
    if (!gig) return;
    const result = mode === "account" ? await postSave("gig-delete", { id: gig.id }) : deleteGig({ storage: window.localStorage, fixture: sampleData, id: gig.id });
    if (!result.ok) {
      setNote((mode === "account" ? accountSaveMessage(result.code) : null) ?? DELETE_ERRORS[result.code] ?? "That gig could not be deleted. Nothing was changed.");
      return;
    }
    setNote(`Deleted the gig at ${gig.venue}.`);
    onChanged();
  }
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [audience, setAudience] = useState("");
  const needle = query.toLowerCase().trim();
  const shown = gigs.filter(
    (g) =>
      `${g.venue} ${g.dateText} ${g.audience ?? ""} ${g.note}`.toLowerCase().includes(needle) &&
      matchesDate(g.date, date) &&
      (!audience || g.audience === audience),
  );
  const count = shown.length;
  return (
    <>
      <aside>
        <div className="paper note pin">
          <h2>Search talks</h2>
          <input type="search" aria-label="Search talks" placeholder="Venue or keyword" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="paper pin">
          <label>
            Date
            <select value={date} onChange={(e) => setDate(e.target.value)}>
              <option value="">All dates</option>
              {dateOptions.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Audience
            <select value={audience} onChange={(e) => setAudience(e.target.value)}>
              <option value="">All audiences</option>
              {audienceOptions.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setDate("");
              setAudience("");
            }}
          >
            Reset filters
          </button>
        </div>
      </aside>
      <section>
        <h2 className="title-tape">The Memory</h2>
        <div className="tag" role="status">
          {count > 0 ? `${count} ${count === 1 ? "gig" : "gigs"} · newest first` : "No matches. Try another filter."}
        </div>
        <a className="tag logtape" href="/memory/log">
          Log a gig
        </a>
        <div id="tickets">
          {shown.map((g) => (
            <Ticket key={g.id} gig={g} sample={isSample(g.id)} actions={canChange(g.id) ? { editHref: `/memory/log?gig=${encodeURIComponent(g.id)}`, onDelete: () => setPending(g) } : null} />
          ))}
        </div>
        {note ? <div className="tag" role="status">{note}</div> : null}
      </section>
      <ConfirmDialog open={pending !== null} title="Delete this gig?" confirmLabel="Delete" onConfirm={confirmDelete} onCancel={() => setPending(null)}>
        <p>{pending ? `Delete the gig at ${pending.venue} on ${pending.dateText}? Its segment ratings go too.` : ""}</p>
      </ConfirmDialog>
    </>
  );
}