// Job: The Memory's search note, filters, count tape and the gig stubs, filtered in the browser.
'use client';
import { useState } from "react";
import { matchesDate } from "../lib/memory-filter.js";
import type { GigView } from "../lib/ui/model";
import Ticket from "./Ticket";

type Props = { gigs: GigView[]; dateOptions: Array<{ value: string; label: string }>; audienceOptions: string[] };

export default function MemoryBoard({ gigs, dateOptions, audienceOptions }: Props) {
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
            <Ticket key={g.id} gig={g} />
          ))}
        </div>
      </section>
    </>
  );
}