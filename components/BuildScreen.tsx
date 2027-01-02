// Job: The Build a talk screen: the editable invite, building an outline from the speaker's own segments, its tapes, cards, gaps, sum, and reordering.
'use client';
import { useEffect, useMemo, useRef, useState } from "react";
import { buildCandidates } from "../lib/candidates.js";
import { loadMerged } from "../lib/demo-store.js";
import { checkInvite } from "../lib/invite-form.js";
import { totalOf } from "../lib/fit.js";
import { moveRow, removeRow } from "../lib/outline-rows.js";
import { buildOutline } from "../lib/pick-client.js";
import { swapOptions, swapRow } from "../lib/swap.js";
import { ERROR_TAPE, EMPTY_LINE, FALLBACK_TAPE, REUSED_TAPE, ZERO_FIT_LINE, guardTape, reasonOf, trimmedTape } from "../lib/ui/pick-copy";
import { inviteFor } from "../lib/starter-invite.js";
import { sampleData, sampleInviteData } from "../lib/ui/demo";
import type { Model } from "../lib/ui/model";
import { markFor } from "../lib/ui/tally";
import EmptyState from "./EmptyState";
import GapCard from "./GapCard";
import InviteEditor, { type InviteForm } from "./InviteEditor";
import MinutesCard from "./MinutesCard";
import { useMode } from "./ModeProvider";
import OutlineCard, { type DisplayRow, type SwapOption } from "./OutlineCard";
import OutlineStamps from "./OutlineStamps";
import PencilSum from "./PencilSum";
import StartHere from "./StartHere";

type Shown = {
  rows: DisplayRow[];
  gaps: string[];
  source: "saved" | "model" | "reused" | "fallback" | "empty" | "emptied";
  reason?: string;
  trimmed: number;
  minutes: number;
  invite: any;
  fresh: boolean;
};

const toForm = (invite: any): InviteForm => ({
  event: invite.event,
  minutes: String(invite.minutes),
  audience: invite.audience,
  timeOfDay: invite.timeOfDay,
  notes: invite.notes ?? "",
  onlyTalkId: invite.onlyTalkId ?? "",
});

export default function BuildScreen({ model }: { model: Model }) {
  const { mode, data: accountData } = useMode();
  const account = mode === "account" && accountData;
  // Signed in, the invite and the data are the speaker's own; in demo mode, the sample invite and the sample plus this browser's saves.
  const startInvite = account ? inviteFor(accountData) : sampleInviteData;
  const [form, setForm] = useState<InviteForm>(toForm(startInvite));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [data, setData] = useState<any>(account ? accountData : sampleData);
  const [building, setBuilding] = useState(false);
  const [live, setLive] = useState("");
  const [tape, setTape] = useState<{ text: string; alert?: boolean } | null>(null);
  const [shown, setShown] = useState<Shown | null>(
    model.outline
      ? { rows: model.outline.picks.map((p) => ({ segmentId: p.segmentId, title: p.title, minutes: p.minutes, why: p.why, mark: p.mark })), gaps: model.outline.gaps, source: "saved", trimmed: 0, minutes: model.invite.minutes, invite: startInvite, fresh: false }
      : null,
  );
  const focusAfter = useRef<string | null>(null);

  useEffect(() => {
    if (account) {
      setData(accountData);
      return;
    }
    try {
      setData(loadMerged(sampleData, window.localStorage).data);
    } catch {
      // Keep the sample if the browser will not say.
    }
  }, []);
  useEffect(() => {
    if (!focusAfter.current) return;
    const target = document.querySelector<HTMLElement>(`[data-ctl="${focusAfter.current}"]`) ?? document.querySelector<HTMLElement>(".buildit");
    focusAfter.current = null;
    target?.focus();
  });

  const talks = useMemo(() => (data.talks as Array<{ id: string; title: string }>).map((t) => ({ id: t.id, title: t.title })), [data]);
  const talkIds = useMemo(() => new Set(talks.map((t) => t.id)), [talks]);

  async function build() {
    if (building) return;
    setTape(null);
    const checked = checkInvite(form, { talkIds });
    if (!checked.ok) {
      setErrors(checked.errors);
      setLive("The invite needs a fix before it can be built. Each problem is marked.");
      return;
    }
    setErrors({});
    const invite = checked.invite as any;
    const found = buildCandidates(data, { onlyTalkId: invite.onlyTalkId });
    if (!found.ok) {
      setTape({ text: found.code === "UNKNOWN_ONLY_TALK" ? "That talk is not in your memory." : "You have no talks yet. Add a talk first." });
      return;
    }
    setBuilding(true);
    setLive("Pinning your cards...");
    try {
      const built = await buildOutline({ invite, candidates: found.candidates, fetchFn: (...args) => fetch(...args), storage: account ? null : window.localStorage, account: Boolean(account) });
      const rows: DisplayRow[] = built.rows.map((r) => ({ segmentId: r.segmentId, title: r.title, minutes: r.minutes, why: r.why, mark: markFor(r.average) }));
      const source = built.source === "none" ? "empty" : built.source;
      setShown({ rows, gaps: built.gaps, source: source as Shown["source"], reason: built.reason, trimmed: built.trimmed, minutes: invite.minutes, invite, fresh: true });
      setLive(
        source === "fallback"
          ? "The model did not answer, so the cards were picked by rating."
          : rows.length === 0
            ? "No cards pinned."
            : `${rows.length} cards pinned, ${totalOf(rows)} of ${invite.minutes} min`,
      );
    } catch {
      setTape({ text: ERROR_TAPE, alert: true });
    } finally {
      setBuilding(false);
    }
  }

  function change(next: DisplayRow[], message: string, focus: string | null) {
    if (!shown) return;
    setShown({ ...shown, rows: next, fresh: false, source: next.length === 0 ? "emptied" : shown.source, trimmed: 0 });
    focusAfter.current = focus;
    setLive(message);
  }
  const move = (i: number, delta: number) => {
    if (!shown) return;
    const next = moveRow(shown.rows, i, delta);
    const id = shown.rows[i].segmentId;
    const at = i + delta;
    change(next, `Moved ${delta < 0 ? "up" : "down"} to place ${at + 1}.`, `${id}-${at === 0 ? "down" : at === next.length - 1 ? "up" : delta < 0 ? "up" : "down"}`);
  };
  const remove = (i: number) => {
    if (!shown) return;
    const next = removeRow(shown.rows, i);
    const after = next[Math.min(i, next.length - 1)];
    change(next, `Removed. ${next.length} cards, ${totalOf(next)} min.`, after ? `${after.segmentId}-remove` : null);
  };

  const candidatesNow = () => {
    const found = buildCandidates(data, { onlyTalkId: shown?.invite?.onlyTalkId });
    return found.ok ? found.candidates : [];
  };
  const swapped = (i: number, id: string) => {
    if (!shown) return;
    const pool = candidatesNow();
    const candidate = pool.find((c) => c.id === id);
    if (!candidate) return;
    const old = shown.rows[i].title;
    const next: DisplayRow[] = swapRow(shown.rows, i, candidate).map((r, at) => (at === i ? { segmentId: r.segmentId, title: r.title, minutes: r.minutes, why: r.why, mark: markFor(candidate.average) } : shown.rows[at]));
    change(next, `Swapped ${old} for ${candidate.title}.`, `${candidate.id}-swap`);
  };
  if (model.talkCount === 0) {
    return (
      <main>
        <h1 className="sr">Build a talk</h1>
        <section>
          <h2 className="title-tape">Your outline</h2>
          <EmptyState kind="no-talks" />
        </section>
      </main>
    );
  }
  const rows = shown?.rows ?? [];
  const sum = rows.map((r) => r.minutes);
  const savedPicks = model.outline?.picks.map((p) => p.segmentId).join(",");
  const savedId = shown?.source === "saved" && model.outline && savedPicks === rows.map((r) => r.segmentId).join(",") ? model.outline.id : null;
  const zeroLine = !shown || rows.length > 0 ? null : shown.source === "empty" ? EMPTY_LINE : shown.source === "emptied" ? "You removed every card. Press Build it to build again." : ZERO_FIT_LINE;
  return (
    <main>
      <h1 className="sr">Build a talk</h1>
      <StartHere />
      <div className="sr" role="status" aria-live="polite">{live}</div>
      <aside id="side">
        <InviteEditor form={form} errors={errors} talks={talks} building={building} onChange={(field, value) => setForm({ ...form, [field]: value })} onBuild={build} />
        {shown ? <MinutesCard total={totalOf(rows)} minutes={shown.minutes} /> : null}
        {shown ? shown.gaps.map((topic, i) => <GapCard key={`${i}-${topic}`} topic={topic} />) : null}
      </aside>
      <section id="builder">
        <h2 className="title-tape">Your outline</h2>
        {mode === "demo" && shown?.source === "saved" ? <div className="tag" role="status">Sample outline for Dana. Press Build it to make your own.</div> : null}
        {building ? <div className="tag" role="status">Pinning your cards...</div> : null}
        {tape ? <div className={tape.alert ? "tag flag" : "tag"} role={tape.alert ? "alert" : "status"}>{tape.text}</div> : null}
        {shown && shown.source === "fallback" ? (
          <div className="tag flag" role="status">
            {guardTape(shown.reason) ?? (
              <>
                {FALLBACK_TAPE}
                <br />
                Reason: {reasonOf(shown.reason)}.
              </>
            )}
          </div>
        ) : null}
        {shown && shown.source === "reused" ? <div className="tag" role="status">{REUSED_TAPE}</div> : null}
        {shown && shown.trimmed > 0 ? <div className="tag" role="status">{trimmedTape(shown.trimmed, shown.minutes)}</div> : null}
        {zeroLine ? <div className="tag" role="status">{zeroLine}</div> : null}
        {rows.map((row, i) => (
          <OutlineCard
            key={row.segmentId}
            row={row}
            number={i + 1}
            delay={shown?.fresh ? i * 80 : undefined}
            controls={{ index: i, count: rows.length, onUp: () => move(i, -1), onDown: () => move(i, 1), onRemove: () => remove(i), onSwap: (id: string) => swapped(i, id), swapOptions: swapOptions({ candidates: candidatesNow(), rows, index: i, minutes: shown?.minutes ?? 0 }) as SwapOption[] }}
          />
        ))}
        {!shown ? <EmptyState kind="no-outline" /> : null}
        {shown && (rows.length > 0 || shown.gaps.length > 0) ? (
          <div id="actions">
            {rows.length > 0 ? <PencilSum minutes={sum} /> : null}
            <OutlineStamps key={rows.map((r) => r.segmentId).join(",")} rows={rows} gaps={shown.gaps} invite={shown.invite} data={data} savedOutlineId={savedId} onAnnounce={setLive} />
          </div>
        ) : null}
      </section>
    </main>
  );
}
