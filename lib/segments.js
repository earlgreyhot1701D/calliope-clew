// Job: Build, edit and label proposed segments from stored paragraphs, and make the deterministic one-per-slide-or-heading split.
/** @typedef {{key: string, title: string, paragraphIds: string[], minutes: number, edited: boolean}} Draft */
export const WORDS_PER_MINUTE = 130;
export const TITLE_MAX = 60;
export const MINUTES_MAX = 1000;

/** A word is a run of non-space characters. */
export function wordCount(text) {
  const words = text.trim().match(/\S+/g);
  return words ? words.length : 0;
}

/** PRD G4: words / 130, rounded up, at least 1. */
export function estimateMinutes(text) {
  return Math.max(1, Math.ceil(wordCount(text) / WORDS_PER_MINUTE));
}

const codePoints = (text) => Array.from(text);

/** A title from the speaker's own words: one line, at most 60 characters, cut at a word when there is one. */
export function cutTitle(text) {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  const points = codePoints(oneLine);
  if (points.length <= TITLE_MAX) return oneLine;
  const head = points.slice(0, TITLE_MAX).join('');
  const space = head.lastIndexOf(' ');
  return (space > 20 ? head.slice(0, space) : head).trim();
}

export const byIdMap = (paragraphs) => new Map(paragraphs.map((p) => [p.id, p]));

/** The segment text: stored paragraph texts joined by a blank line. Nothing else can reach it. */
export function textOf(draft, byId) {
  return draft.paragraphIds.map((id) => byId.get(id)?.text ?? '').join('\n\n');
}

/** @returns {Draft} */
const makeDraft = (title, paragraphIds, byId) => {
  const draft = { key: paragraphIds[0], title, paragraphIds, minutes: 1, edited: false };
  return { ...draft, minutes: estimateMinutes(textOf(draft, byId)) };
};

/**
 * Turn verified groups into drafts. Returns null unless the groups cover every paragraph once, in order.
 * @param {Array<{title: string, paragraphIds: string[]}>} groups
 * @param {Array<{id: string, text: string}>} paragraphs
 * @returns {Draft[] | null}
 */
export function draftsFromGroups(groups, paragraphs) {
  if (!Array.isArray(groups) || groups.length === 0) return null;
  const byId = byIdMap(paragraphs);
  const flat = groups.flatMap((g) => (Array.isArray(g?.paragraphIds) ? g.paragraphIds : []));
  if (flat.length !== paragraphs.length || flat.some((id, i) => id !== paragraphs[i].id)) return null;
  const drafts = [];
  for (const group of groups) {
    if (typeof group.title !== 'string' || group.paragraphIds.length === 0) return null;
    const title = cutTitle(group.title);
    if (title === '') return null;
    drafts.push(makeDraft(title, [...group.paragraphIds], byId));
  }
  return drafts;
}

/**
 * One segment per slide, and one per heading in a draft. Draft paragraphs before the first heading form one segment.
 * @param {Array<{id: string, text: string, origin: string, kind: string}>} paragraphs
 * @returns {Draft[]}
 */
export function fallbackDrafts(paragraphs) {
  const byId = byIdMap(paragraphs);
  const runs = [];
  paragraphs.forEach((p, i) => {
    const previous = paragraphs[i - 1];
    const startsNew = !previous || p.kind === 'heading' || p.origin !== previous.origin;
    if (startsNew) runs.push([]);
    runs[runs.length - 1].push(p);
  });
  return runs.map((run) => makeDraft(cutTitle(run[0].text), run.map((p) => p.id), byId));
}

const runsOf = (numbers) => {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  const runs = [];
  for (const n of sorted) {
    const last = runs[runs.length - 1];
    if (last && n === last[1] + 1) last[1] = n;
    else runs.push([n, n]);
  }
  return runs.map(([a, b]) => (a === b ? String(a) : `${a} to ${b}`)).join(', ');
};

/** "Slides 3 to 4 + draft paragraph 4". Draft numbers are positions in the version; slide numbers come from the origin. */
export function sourceLabel(paragraphs) {
  const slides = paragraphs.filter((p) => p.origin.startsWith('slide:')).map((p) => Number(p.origin.slice(6)));
  const drafts = paragraphs.filter((p) => p.origin === 'draft').map((p) => p.index + 1);
  const parts = [];
  if (slides.length > 0) parts.push(`${new Set(slides).size === 1 ? 'slide' : 'slides'} ${runsOf(slides)}`);
  if (drafts.length > 0) parts.push(`draft ${new Set(drafts).size === 1 ? 'paragraph' : 'paragraphs'} ${runsOf(drafts)}`);
  const label = parts.join(' + ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** @returns {{ok: true, drafts: Draft[]} | {ok: false, code: string}} */
export function renameDraft(drafts, index, title) {
  const clean = typeof title === 'string' ? title.replace(/\s+/g, ' ').trim() : '';
  if (!drafts[index] || clean === '' || codePoints(clean).length > TITLE_MAX) return { ok: false, code: 'BAD_TITLE' };
  return { ok: true, drafts: drafts.map((d, i) => (i === index ? { ...d, title: clean } : d)) };
}

/** @returns {{ok: true, drafts: Draft[]} | {ok: false, code: string}} */
export function setMinutes(drafts, index, minutes) {
  if (!drafts[index] || !Number.isInteger(minutes) || minutes < 1 || minutes > MINUTES_MAX) return { ok: false, code: 'BAD_MINUTES' };
  return { ok: true, drafts: drafts.map((d, i) => (i === index ? { ...d, minutes, edited: true } : d)) };
}

/**
 * Join a segment with the one after it. Minutes are worked out again from the joined text.
 * @returns {{ok: true, drafts: Draft[]} | {ok: false, code: string}}
 */
export function mergeNext(drafts, index, byId) {
  if (!drafts[index] || !drafts[index + 1]) return { ok: false, code: 'NO_NEXT' };
  const merged = makeDraft(drafts[index].title, [...drafts[index].paragraphIds, ...drafts[index + 1].paragraphIds], byId);
  return { ok: true, drafts: [...drafts.slice(0, index), { ...merged, key: drafts[index].key }, ...drafts.slice(index + 2)] };
}

/**
 * Split between paragraph k-1 and k of a segment (1 to length - 1). The second part gets a title from its first paragraph.
 * @returns {{ok: true, drafts: Draft[]} | {ok: false, code: string}}
 */
export function splitAt(drafts, index, k, byId) {
  const draft = drafts[index];
  if (!draft || !Number.isInteger(k) || k < 1 || k >= draft.paragraphIds.length) return { ok: false, code: 'NO_SPLIT' };
  const first = makeDraft(draft.title, draft.paragraphIds.slice(0, k), byId);
  const second = makeDraft(cutTitle(byId.get(draft.paragraphIds[k])?.text ?? ''), draft.paragraphIds.slice(k), byId);
  return { ok: true, drafts: [...drafts.slice(0, index), { ...first, key: draft.key }, second, ...drafts.slice(index + 1)] };
}
