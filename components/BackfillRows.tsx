// Job: The "Given this before? Log those gigs" rows: venue and date, with rating, audience, minutes, note and used segments optional.
'use client';
import { MAX_ROWS, blankRow, type BackfillRow } from "../lib/backfill.js";
import type { Draft } from "../lib/segments.js";

type Props = {
  open: boolean;
  onOpen: (open: boolean) => void;
  rows: BackfillRow[];
  onRows: (rows: BackfillRow[]) => void;
  errors: Record<string, Record<string, string>>;
  drafts: Draft[];
  versionNumber: number;
  newKey: () => string;
};

export default function BackfillRows({ open, onOpen, rows, onRows, errors, drafts, versionNumber, newKey }: Props) {
  const change = (key: string, patch: Partial<BackfillRow>) => onRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  return (
    <div>
      <div className="tag">
        <button
          type="button"
          className="linkish"
          aria-expanded={open}
          aria-controls="backfill"
          onClick={() => {
            if (!open && rows.length === 0) onRows([blankRow(newKey())]);
            onOpen(!open);
          }}
        >
          Given this before? Log those gigs
        </button>
      </div>
      {open ? (
        <div id="backfill" className="paper pin">
          <p>Each gig is saved with this version when you save the talk. Only the venue and date are needed.</p>
          {rows.map((row, i) => {
            const e = errors[row.key] ?? {};
            return (
              <fieldset key={row.key} style={{ border: "none", padding: 0, margin: "14px 0 0" }}>
                <legend>Gig {i + 1}</legend>
                <div className="twocol">
                  <label className="field">
                    <span>Venue</span>
                    <input value={row.venue} onChange={(event) => change(row.key, { venue: event.target.value })} aria-invalid={e.venue ? true : undefined} />
                    {e.venue ? <small className="flag" role="alert">{e.venue}</small> : null}
                  </label>
                  <label className="field">
                    <span>Date</span>
                    <input type="date" value={row.date} onChange={(event) => change(row.key, { date: event.target.value })} aria-invalid={e.date ? true : undefined} />
                    {e.date ? <small className="flag" role="alert">{e.date}</small> : null}
                  </label>
                </div>
                <div className="twocol">
                  <label className="field">
                    <span>Audience (optional)</span>
                    <input value={row.audience} onChange={(event) => change(row.key, { audience: event.target.value })} aria-invalid={e.audience ? true : undefined} />
                    {e.audience ? <small className="flag" role="alert">{e.audience}</small> : null}
                  </label>
                  <label className="field">
                    <span>Minutes (optional)</span>
                    <input inputMode="numeric" value={row.minutes} onChange={(event) => change(row.key, { minutes: event.target.value })} aria-invalid={e.minutes ? true : undefined} />
                    {e.minutes ? <small className="flag" role="alert">{e.minutes}</small> : null}
                  </label>
                </div>
                <label className="field">
                  <span>Note (optional)</span>
                  <input value={row.note} onChange={(event) => change(row.key, { note: event.target.value })} aria-invalid={e.note ? true : undefined} />
                  {e.note ? <small className="flag" role="alert">{e.note}</small> : null}
                </label>
                <div role="group" aria-label={`How gig ${i + 1} landed, optional`}>
                  <span>How it landed (optional)</span>
                  <div className="pick">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" aria-pressed={row.rating === n} onClick={() => change(row.key, { rating: row.rating === n ? null : n })}>
                        {n} of 5
                      </button>
                    ))}
                  </div>
                </div>
                <div role="group" aria-label={`Segments used at gig ${i + 1}, optional`}>
                  <span>Segments used (optional)</span>
                  {drafts.map((d) => {
                    const used = row.used[d.key] ?? { marked: false, rating: null };
                    return (
                      <div key={d.key}>
                        <label>
                          <input type="checkbox" checked={used.marked} onChange={(event) => change(row.key, { used: { ...row.used, [d.key]: { ...used, marked: event.target.checked } } })} />
                          {d.title}
                        </label>
                        {used.marked ? (
                          <div className="pick" role="group" aria-label={`Rating for ${d.title}, optional`}>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button key={n} type="button" aria-pressed={used.rating === n} onClick={() => change(row.key, { used: { ...row.used, [d.key]: { ...used, rating: used.rating === n ? null : n } } })}>
                                {n} of 5
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                <small>Attached to version {versionNumber}</small>{" "}
                <button type="button" onClick={() => onRows(rows.filter((r) => r.key !== row.key))}>
                  Remove gig {i + 1}
                </button>
              </fieldset>
            );
          })}
          {rows.length < MAX_ROWS ? (
            <button type="button" onClick={() => onRows([...rows, blankRow(newKey())])}>
              Add another gig
            </button>
          ) : (
            <p>That is the most gigs to log at once ({MAX_ROWS}).</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
