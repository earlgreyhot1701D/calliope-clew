// Job: The Add a talk screen: read a deck and a draft in the browser, propose segments, let the speaker edit, confirm and save to this browser or the account.
'use client';
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gigsFromRows, type BackfillRow } from "../lib/backfill.js";
import { clearAdditions, hasAdditions, loadAdditions, loadMerged, newId, saveProposal, versionFor } from "../lib/demo-store.js";
import { combine } from "../lib/ingest/combine.js";
import { readDraft } from "../lib/ingest/draft.js";
import { readPptx, slidesToParagraphs } from "../lib/ingest/pptx.js";
import { byIdMap, mergeNext, renameDraft, setMinutes, splitAt, type Draft } from "../lib/segments.js";
import { proposeSegments } from "../lib/split-client.js";
import { READER_ERRORS, SAVE_ERRORS, SPLIT_GUARD, reasonText } from "../lib/ui/add-copy";
import { sampleData } from "../lib/ui/demo";
import AddRail from "./AddRail";
import BackfillRows from "./BackfillRows";
import { accountSaveMessage, postSave, saveLine, SAVED_LINE } from "../lib/save-client.js";
import ConfirmDialog from "./ConfirmDialog";
import { useMode } from "./ModeProvider";
import { SAMPLE_DRAFT, SAMPLE_TITLE } from "../lib/sample-draft.js";
import PencilSum from "./PencilSum";
import ProposedRow, { type Par } from "./ProposedRow";

type Proposal = { versionId: string; paragraphs: Par[]; sourceKind: string; sourceText: string; drafts: Draft[]; source: "model" | "simple"; reason?: string };
type Deck = { name: string; slides: number; paragraphs: Array<{ text: string; origin: string; kind: string }> };
type Saved = { number: number; talkId: string; firstSegmentId: string; gigs: number; segments: number; title: string };

// Reasons where the route was never called, so "the answer did not check out" would be wrong.
const NOT_ASKED = new Set(["TOO_SHORT", "TOO_MANY", "TOO_LONG", "CAP"]);
const MAX_DECK_BYTES = 20 * 1024 * 1024;
const MAX_MD_BYTES = 400_000;

export default function AddTalkScreen() {
  const [title, setTitle] = useState("");
  const [deck, setDeck] = useState<Deck | null>(null);
  const [deckError, setDeckError] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [draftParagraphs, setDraftParagraphs] = useState<Array<{ text: string; origin: string; kind: string }> | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [splitting, setSplitting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [rows, setRows] = useState<BackfillRow[]>([]);
  const [rowErrors, setRowErrors] = useState<Record<string, Record<string, string>>>({});
  const [backfillOpen, setBackfillOpen] = useState(false);
  const [pendingGigs, setPendingGigs] = useState<ReturnType<typeof gigsFromRows> | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [live, setLive] = useState("");
  const [known, setKnown] = useState<any>(sampleData);
  const [added, setAdded] = useState(false);
  const runId = useRef(0);

  const { mode, data: accountData } = useMode();
  const router = useRouter();
  const refreshKnown = useCallback(() => {
    // Signed in, versions are numbered against the speaker's own talks, and nothing is read from this browser.
    if (mode === "account" && accountData) {
      setKnown(accountData);
      setAdded(false);
      return;
    }
    try {
      const merged = loadMerged(sampleData, window.localStorage);
      setKnown(merged.data);
      setAdded(hasAdditions(loadAdditions(window.localStorage).additions));
    } catch {
      setKnown(sampleData);
    }
  }, [mode, accountData]);
  useEffect(refreshKnown, [refreshKnown]);

  // Pasted text is read 300 ms after the last keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (draftText.trim() === "") {
        setDraftParagraphs(null);
        setDraftError(null);
        return;
      }
      const result = readDraft(draftText);
      setDraftParagraphs(result.ok ? result.paragraphs : null);
      setDraftError(result.ok ? null : READER_ERRORS[result.code] ?? READER_ERRORS.READ_FAILED);
      if (result.ok) setLive(`${result.paragraphs.length} paragraphs read`);
    }, 300);
    return () => clearTimeout(timer);
  }, [draftText]);

  const inputsKey = `${deck?.name ?? ""}|${deck?.paragraphs.length ?? 0}|${draftParagraphs?.length ?? 0}|${draftText.length}`;
  useEffect(() => {
    runId.current += 1;
    setProposal(null);
    setSplitting(false);
    setProblem(null);
  }, [inputsKey]);

  const next = useMemo(() => versionFor(known, title), [known, title]);
  const versionLine = title.trim() === "" ? "Give the talk a title." : next.talk ? `Version ${next.number} of this talk` : "Version 1 of a new talk";

  async function onDeck(file: File | null | undefined) {
    if (!file) return;
    setDeckError(null);
    if (!/\.pptx$/i.test(file.name)) return fail("NOT_PPTX");
    if (file.size > MAX_DECK_BYTES) return fail("TOO_BIG");
    try {
      const result = await readPptx(new Uint8Array(await file.arrayBuffer()));
      if (!result.ok) return fail(result.code);
      const paragraphs = slidesToParagraphs(result.slides);
      if (paragraphs.length === 0) return fail("EMPTY");
      setDeck({ name: file.name, slides: result.slides.length, paragraphs });
      setLive(`${file.name}: ${result.slides.length} slides read`);
    } catch {
      fail("READ_FAILED");
    }
    function fail(code: string) {
      setDeck(null);
      setDeckError(READER_ERRORS[code] ?? READER_ERRORS.READ_FAILED);
    }
  }

  async function onDraftFile(file: File | null | undefined) {
    if (!file) return;
    if (file.size > MAX_MD_BYTES) {
      setDraftError(READER_ERRORS.TOO_LONG);
      return;
    }
    try {
      setDraftText(await file.text());
    } catch {
      setDraftError(READER_ERRORS.READ_FAILED);
    }
  }

  async function propose() {
    setProblem(null);
    const versionId = newId("ver");
    const combined = combine({ draft: draftParagraphs, deck: deck?.paragraphs ?? null, versionId });
    if (!combined.ok) {
      setProblem(READER_ERRORS[combined.code] ?? READER_ERRORS.READ_FAILED);
      return;
    }
    const mine = ++runId.current;
    setSplitting(true);
    setLive("Sorting your paragraphs...");
    const result = await proposeSegments(combined.paragraphs);
    if (mine !== runId.current) return;
    setSplitting(false);
    setProposal({ versionId, paragraphs: combined.paragraphs, sourceKind: combined.sourceKind, sourceText: combined.sourceText, drafts: result.drafts, source: result.source, reason: result.reason });
    setLive(`${result.drafts.length} segments proposed`);
  }

  const byId = useMemo(() => byIdMap(proposal?.paragraphs ?? []), [proposal]);
  const update = (drafts: Draft[]) => proposal && setProposal({ ...proposal, drafts });

  function press() {
    if (!proposal) return;
    setProblem(null);
    if (title.trim() === "") {
      setProblem(SAVE_ERRORS.BAD_TITLE);
      return;
    }
    const checked = gigsFromRows(rows);
    if (!checked.ok) {
      setRowErrors(checked.errors);
      setBackfillOpen(true);
      setProblem("Some gigs need a fix before saving. Each one is marked below.");
      return;
    }
    setRowErrors({});
    setPendingGigs(checked);
    setConfirmOpen(true);
  }

  async function save() {
    setConfirmOpen(false);
    if (!proposal || !pendingGigs || !pendingGigs.ok) return;
    if (mode === "account") {
      const sent = await postSave("talk", { title, versionId: proposal.versionId, sourceKind: proposal.sourceKind, sourceText: proposal.sourceText, paragraphs: proposal.paragraphs, drafts: proposal.drafts, gigs: pendingGigs.gigs });
      if (!sent.ok) {
        setProblem(accountSaveMessage(sent.code) ?? SAVE_ERRORS[sent.code] ?? SAVE_ERRORS.INVALID);
        return;
      }
      setSaved({ number: Number(sent.ids.number), talkId: sent.ids.talkId, firstSegmentId: sent.ids.firstSegmentId ?? "", gigs: pendingGigs.gigs.length, segments: proposal.drafts.length, title: title.trim() });
      setLive(SAVED_LINE.account);
      router.refresh();
      return;
    }
    const result = saveProposal({
      storage: window.localStorage,
      fixture: sampleData,
      title,
      versionId: proposal.versionId,
      sourceKind: proposal.sourceKind,
      sourceText: proposal.sourceText,
      paragraphs: proposal.paragraphs,
      drafts: proposal.drafts,
      gigs: pendingGigs.gigs as any,
    });
    if (!result.ok) {
      setProblem(SAVE_ERRORS[result.code] ?? SAVE_ERRORS.INVALID);
      return;
    }
    const first = result.additions.segments.find((s: { versionId: string }) => s.versionId === proposal.versionId);
    setSaved({ number: result.number, talkId: result.talkId, firstSegmentId: first ? first.id : "", gigs: pendingGigs.gigs.length, segments: proposal.drafts.length, title: title.trim() });
    setLive("Saved in this browser. Nothing left your device.");
    refreshKnown();
  }

  function startOver() {
    setSaved(null);
    setTitle("");
    setDeck(null);
    setDraftText("");
    setDraftParagraphs(null);
    setProposal(null);
    setRows([]);
    setBackfillOpen(false);
    setProblem(null);
  }

  const sources = (deck ? 1 : 0) + (draftParagraphs ? 1 : 0);
  const gigCount = pendingGigs && pendingGigs.ok ? pendingGigs.gigs.length : 0;
  const total = proposal ? proposal.drafts.reduce((sum, d) => sum + d.minutes, 0) : 0;

  return (
    <main>
      <AddRail
        title={title}
        onTitle={(value) => {
          setTitle(value);
          setSaved(null);
        }}
        versionLine={versionLine}
        deckName={deck?.name ?? null}
        deckSlides={deck?.slides ?? 0}
        deckError={deckError}
        onDeck={onDeck}
        draftText={draftText}
        onDraftText={setDraftText}
        onSampleDraft={() => {
          // Fills the box from the bundled sample; no request until the speaker presses Propose segments.
          setTitle(SAMPLE_TITLE);
          setDraftText(SAMPLE_DRAFT);
          setLive(`Sample draft loaded: ${SAMPLE_TITLE}.`);
        }}
        onDraftFile={onDraftFile}
        draftCount={draftParagraphs?.length ?? 0}
        draftError={draftError}
        draftChars={Array.from(draftText).length}
      />
      <section>
        <h1>Proposed segments</h1>
        <div className="sr" role="status" aria-live="polite">{live}</div>
        {saved ? (
          <div className="paper pin" role="status">
            <h2>Saved.</h2>
            <p>
              {saved.segments} segments{saved.gigs > 0 ? ` and ${saved.gigs} gigs` : ""} saved as version {saved.number} of {saved.title}. {mode === "account" ? SAVED_LINE.account : SAVED_LINE.demo}
            </p>
            <p>
              {saved.firstSegmentId ? <a href={`/segments/${encodeURIComponent(saved.firstSegmentId)}`}>See your segments</a> : null}
              {saved.number > 1 ? <> · <a href={`/changes/${encodeURIComponent(saved.talkId)}`}>See what changed</a></> : null}
            </p>
            <button type="button" onClick={startOver}>Add another talk</button>
          </div>
        ) : !proposal ? (
          <>
            <div className="tag" role="status">
              {splitting ? "Sorting your paragraphs..." : sources === 0 ? "Drop a deck or paste a draft, then ask for segments." : "Read. Press Propose segments when you are ready."}
            </div>
            {problem ? <div className="tag flag" role="alert">{problem}</div> : null}
            <div id="actions">
              <button type="button" className="stamp" disabled={sources === 0 || title.trim() === "" || splitting} onClick={propose}>
                Propose segments
              </button>
              {title.trim() === "" && sources > 0 ? <div id="message" role="status">Give the talk a title first.</div> : null}
            </div>
          </>
        ) : (
          <>
            <div className="tag" role="status">
              {proposal.drafts.length} segments, built from your own words. Check each one, then save.
            </div>
            <div className="tag" role="status">
              {proposal.source === "model"
                ? "The model suggested these groups. Check each one."
                : SPLIT_GUARD[proposal.reason ?? ""]
                  ? SPLIT_GUARD[proposal.reason ?? ""]
                  : NOT_ASKED.has(proposal.reason ?? "")
                  ? `We used the simple split (one segment per slide or heading). The model was not asked: ${reasonText(proposal.reason)}.`
                  : `We used the simple split (one segment per slide or heading). The model's answer did not check out: ${reasonText(proposal.reason)}.`}
            </div>
            {proposal.drafts.map((draft, i) => (
              <ProposedRow
                key={draft.key}
                number={i + 1}
                draft={draft}
                paragraphs={proposal.paragraphs}
                isLast={i === proposal.drafts.length - 1}
                onRename={(value) => {
                  const r = renameDraft(proposal.drafts, i, value);
                  if (!r.ok) return "Titles are 1 to 60 characters.";
                  update(r.drafts);
                  return null;
                }}
                onMinutes={(value) => {
                  const r = setMinutes(proposal.drafts, i, value);
                  if (!r.ok) return "Minutes are a whole number, 1 or more.";
                  update(r.drafts);
                  return null;
                }}
                onMerge={() => {
                  const r = mergeNext(proposal.drafts, i, byId);
                  if (r.ok) {
                    update(r.drafts);
                    setLive("Merged. Minutes were worked out again.");
                  }
                }}
                onSplit={(k) => {
                  const r = splitAt(proposal.drafts, i, k, byId);
                  if (r.ok) {
                    update(r.drafts);
                    setLive("Split. Minutes were worked out again.");
                  }
                }}
              />
            ))}
            <BackfillRows
              open={backfillOpen}
              onOpen={setBackfillOpen}
              rows={rows}
              onRows={setRows}
              errors={rowErrors}
              drafts={proposal.drafts}
              versionNumber={next.number}
              newKey={() => newId("row")}
            />
            <div id="actions">
              <PencilSum minutes={proposal.drafts.map((d) => d.minutes)} />
              <button type="button" className="stamp" onClick={press}>
                Save this talk
              </button>
              <div id="message" role="status">
                {saveLine(mode)}
              </div>
              {problem ? <div className="tag flag" role="alert">{problem}</div> : null}
            </div>
          </>
        )}
        {added ? (
          <p>
            <button type="button" className="linkish" onClick={() => setClearOpen(true)}>
              Clear what I added
            </button>
          </p>
        ) : null}
      </section>
      <ConfirmDialog open={confirmOpen} title="Save this talk?" confirmLabel="Save" onConfirm={save} onCancel={() => setConfirmOpen(false)}>
        <p>
          Save {proposal?.drafts.length ?? 0} segments ({total} min) as version {next.number} of {title.trim()}
          {gigCount > 0 ? `, and ${gigCount} ${gigCount === 1 ? "gig" : "gigs"}` : ""}?
        </p>
        <p>{saveLine(mode)}</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={clearOpen}
        title="Clear what you added?"
        confirmLabel="Clear"
        onConfirm={() => {
          clearAdditions(window.localStorage);
          setClearOpen(false);
          refreshKnown();
          setLive("Cleared. The sample speaker is back.");
        }}
        onCancel={() => setClearOpen(false)}
      >
        <p>This removes the talks and gigs you added in this browser. The sample speaker stays.</p>
      </ConfirmDialog>
    </main>
  );
}
