// Job: Carry a segment's ratings and gigs up the chain of segments it replaces, while the wording is unchanged.
const MAX_LINKS = 50;
/**
 * Built once per data set. A segment's history is its own ratings plus those of each ancestor
 * (by replacesSegmentId) whose text equals this segment's text. The first ancestor with different
 * text is the "earlier wording". A missing id, a loop or 50 links stops the walk quietly.
 * @param {{segments: Array<object>, segmentRatings: Array<{gigId: string, segmentId: string, rating: number | null}>}} data
 */
export function createHistory(data) {
  const byId = new Map(data.segments.map((s) => [s.id, s]));
  const rowsBy = new Map();
  for (const r of data.segmentRatings) {
    if (!rowsBy.has(r.segmentId)) rowsBy.set(r.segmentId, []);
    rowsBy.get(r.segmentId).push(r);
  }
  const chains = new Map();
  function chainOf(segmentId) {
    const known = chains.get(segmentId);
    if (known) return known;
    const ids = [segmentId];
    let earlierId = null;
    const self = byId.get(segmentId);
    if (self) {
      const seen = new Set(ids);
      let current = self;
      for (let links = 0; links < MAX_LINKS; links++) {
        const nextId = current.replacesSegmentId;
        if (typeof nextId !== 'string' || seen.has(nextId)) break;
        const ancestor = byId.get(nextId);
        if (!ancestor) break;
        if (ancestor.text !== self.text) {
          earlierId = nextId;
          break;
        }
        ids.push(nextId);
        seen.add(nextId);
        current = ancestor;
      }
    }
    const chain = { ids, earlierId };
    chains.set(segmentId, chain);
    return chain;
  }
  const ratingRows = (segmentId) => chainOf(segmentId).ids.flatMap((id) => rowsBy.get(id) ?? []);
  const gigIds = (segmentId) => [...new Set(ratingRows(segmentId).map((r) => r.gigId))];
  function earlier(segmentId) {
    const { earlierId } = chainOf(segmentId);
    const old = earlierId ? byId.get(earlierId) : null;
    if (!old) return null;
    const rows = ratingRows(old.id);
    return {
      id: old.id,
      title: old.title,
      ratings: rows.map((r) => r.rating).filter((n) => typeof n === 'number'),
      gigs: new Set(rows.map((r) => r.gigId)).size,
    };
  }
  return { chainOf, ratingRows, gigIds, earlier };
}
