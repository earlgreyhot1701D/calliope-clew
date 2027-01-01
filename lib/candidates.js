// Job: Build the list of live segments an invite may pick from, optionally from one talk only, and cut the short excerpt the model sees.
const EXCERPT_CHARS = 300;

/** The first 300 characters on one line, cut at a word when there is one after the first 100. No ellipsis. */
export function excerpt(text) {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  const points = Array.from(oneLine);
  if (points.length <= EXCERPT_CHARS) return oneLine;
  const head = points.slice(0, EXCERPT_CHARS).join('');
  const space = head.lastIndexOf(' ');
  return (space > 100 ? head.slice(0, space) : head).trim();
}

/**
 * Live segments only: not retired, and in the highest version number of their talk (PRD G4).
 * @param {object} data a valid export
 * @param {{onlyTalkId?: string}} [options]
 * @returns {{ok: true, candidates: Array<{id: string, title: string, minutes: number, text: string, talkId: string, talkTitle: string, average: number | null, gigs: number}>} | {ok: false, code: 'UNKNOWN_ONLY_TALK' | 'NONE'}}
 */
export function buildCandidates(data, { onlyTalkId } = {}) {
  if (onlyTalkId !== undefined && !data.talks.some((t) => t.id === onlyTalkId)) return { ok: false, code: 'UNKNOWN_ONLY_TALK' };
  const ratingsBySegment = new Map();
  for (const r of data.segmentRatings) {
    if (!ratingsBySegment.has(r.segmentId)) ratingsBySegment.set(r.segmentId, []);
    ratingsBySegment.get(r.segmentId).push(r.rating);
  }
  const candidates = [];
  for (const talk of data.talks) {
    if (onlyTalkId !== undefined && talk.id !== onlyTalkId) continue;
    const versions = data.versions.filter((v) => v.talkId === talk.id);
    if (versions.length === 0) continue;
    const latest = versions.reduce((best, v) => (v.number > best.number ? v : best));
    for (const s of data.segments) {
      if (s.versionId !== latest.id || s.retired) continue;
      const given = ratingsBySegment.get(s.id) ?? [];
      const rated = given.filter((r) => typeof r === 'number');
      candidates.push({
        id: s.id,
        title: s.title,
        minutes: s.minutes,
        text: s.text,
        talkId: talk.id,
        talkTitle: talk.title,
        average: rated.length > 0 ? rated.reduce((sum, r) => sum + r, 0) / rated.length : null,
        gigs: given.length,
      });
    }
  }
  return candidates.length > 0 ? { ok: true, candidates } : { ok: false, code: 'NONE' };
}
