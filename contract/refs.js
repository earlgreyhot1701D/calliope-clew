// Job: Cross-row checks for an export: foreign keys, paragraph order, joined segment text and outline totals.
import { isObject } from './check.js';

/** A segment's text is its paragraphs joined by a blank line (built by code, never by the model). */
export const PARAGRAPH_JOIN = '\n\n';

const rows = (list) => (Array.isArray(list) ? list.filter(isObject) : []);

function indexById(list, table, problems, key = 'id') {
  const map = new Map();
  list.forEach((row, i) => {
    const id = row[key];
    if (typeof id !== 'string') return;
    if (map.has(id)) problems.error(`${table}[${i}].${key}`, 'DUPLICATE_ID', `"${id}" is used twice`);
    else map.set(id, row);
  });
  return map;
}

function needs(map, id, path, problems, label) {
  if (typeof id === 'string' && !map.has(id)) {
    problems.error(path, 'UNKNOWN_REFERENCE', `${label} "${id}" does not exist`);
    return null;
  }
  return typeof id === 'string' ? map.get(id) : null;
}

/**
 * @param {Record<string, unknown>} data an export-shaped object (lists may be missing)
 * @param {ReturnType<typeof import('./problems.js').createProblems>} problems
 */
export function checkRefs(data, problems) {
  const owner = isObject(data.owner) ? data.owner : {};
  const talks = rows(data.talks);
  const versions = rows(data.versions);
  const paragraphs = rows(data.paragraphs);
  const segments = rows(data.segments);
  const gigs = rows(data.gigs);
  const ratings = rows(data.segmentRatings);
  const sources = rows(data.sources);
  const outlines = rows(data.outlines);

  const talkById = indexById(talks, 'talks', problems);
  const versionById = indexById(versions, 'versions', problems);
  const paragraphById = indexById(paragraphs, 'paragraphs', problems);
  const segmentById = indexById(segments, 'segments', problems);
  const gigById = indexById(gigs, 'gigs', problems);
  indexById(sources, 'sources', problems);
  indexById(outlines, 'outlines', problems);

  talks.forEach((t, i) => {
    if (typeof owner.id === 'string' && typeof t.ownerId === 'string' && t.ownerId !== owner.id) {
      problems.error(`talks[${i}].ownerId`, 'OWNER_MISMATCH', 'is not the export owner');
    }
  });

  const versionKeys = new Set();
  versions.forEach((v, i) => {
    needs(talkById, v.talkId, `versions[${i}].talkId`, problems, 'talk');
    const key = `${v.talkId}#${v.number}`;
    if (versionKeys.has(key)) problems.error(`versions[${i}].number`, 'DUPLICATE_VERSION_NUMBER', 'is used twice for this talk');
    versionKeys.add(key);
  });

  const paragraphKeys = new Set();
  paragraphs.forEach((p, i) => {
    needs(versionById, p.versionId, `paragraphs[${i}].versionId`, problems, 'version');
    const key = `${p.versionId}#${p.index}`;
    if (paragraphKeys.has(key)) problems.error(`paragraphs[${i}].index`, 'DUPLICATE_PARAGRAPH_INDEX', 'is used twice in this version');
    paragraphKeys.add(key);
  });

  segments.forEach((s, i) => {
    const at = `segments[${i}]`;
    needs(versionById, s.versionId, `${at}.versionId`, problems, 'version');
    const ids = Array.isArray(s.paragraphIds) ? s.paragraphIds : [];
    const seen = new Set();
    const found = [];
    let clean = ids.length > 0;
    ids.forEach((id, k) => {
      if (seen.has(id)) {
        problems.error(`${at}.paragraphIds[${k}]`, 'DUPLICATE_PARAGRAPH', `"${id}" is listed twice`);
        clean = false;
        return;
      }
      seen.add(id);
      const p = needs(paragraphById, id, `${at}.paragraphIds[${k}]`, problems, 'paragraph');
      if (!p) {
        clean = false;
        return;
      }
      if (p.versionId !== s.versionId) {
        problems.error(`${at}.paragraphIds[${k}]`, 'PARAGRAPH_OTHER_VERSION', 'belongs to a different version');
        clean = false;
      }
      found.push(p);
    });
    if (!clean) return;
    for (let k = 1; k < found.length; k++) {
      if (found[k].index !== found[k - 1].index + 1) {
        problems.error(`${at}.paragraphIds`, 'PARAGRAPHS_NOT_CONTIGUOUS', 'must be consecutive paragraphs in order');
        return;
      }
    }
    if (s.text !== found.map((p) => p.text).join(PARAGRAPH_JOIN)) {
      problems.error(`${at}.text`, 'TEXT_NOT_JOINED', 'must equal its paragraphs joined by a blank line');
    }
  });

  gigs.forEach((g, i) => {
    needs(talkById, g.talkId, `gigs[${i}].talkId`, problems, 'talk');
    const v = needs(versionById, g.versionId, `gigs[${i}].versionId`, problems, 'version');
    if (v && v.talkId !== g.talkId) {
      problems.error(`gigs[${i}].versionId`, 'VERSION_OTHER_TALK', 'belongs to a different talk');
    }
  });

  const ratingKeys = new Set();
  ratings.forEach((r, i) => {
    const at = `segmentRatings[${i}]`;
    const g = needs(gigById, r.gigId, `${at}.gigId`, problems, 'gig');
    const s = needs(segmentById, r.segmentId, `${at}.segmentId`, problems, 'segment');
    const key = `${r.gigId}#${r.segmentId}`;
    if (ratingKeys.has(key)) problems.error(at, 'DUPLICATE_RATING', 'this segment is already recorded at this gig');
    ratingKeys.add(key);
    if (g && s) {
      const v = versionById.get(s.versionId);
      if (v && v.talkId !== g.talkId) problems.error(at, 'RATING_CROSS_TALK', 'the segment and the gig belong to different talks');
    }
  });

  sources.forEach((src, i) => needs(segmentById, src.segmentId, `sources[${i}].segmentId`, problems, 'segment'));

  outlines.forEach((o, i) => {
    const picks = Array.isArray(o.picks) ? o.picks.filter(isObject) : [];
    const picked = picks.map((p) => segmentById.get(p.segmentId));
    // A pick whose segment is gone is valid data (shown as "removed" later); only check the sum when every pick resolves.
    if (picked.every(Boolean) && Number.isInteger(o.totalMinutes)) {
      const sum = picked.reduce((n, s) => n + (Number.isInteger(s.minutes) ? s.minutes : 0), 0);
      if (sum !== o.totalMinutes) {
        problems.error(`outlines[${i}].totalMinutes`, 'TOTAL_MINUTES_MISMATCH', `is ${o.totalMinutes} but the picked segments add up to ${sum}`);
      }
    }
  });
}
