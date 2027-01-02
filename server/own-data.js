// Job: Load the signed-in speaker's rows from Postgres as one ExportFile, in the order the screens expect, checked by the contract.
import { TABLE_SHAPES, toSnake, validateExportFile } from '../contract/index.js';

const PAGE = 1000; // the Data API returns at most 1,000 rows per read
const MAX_PAGES = 200;
const LISTS = [
  ['talks', 'Talk'],
  ['versions', 'Version'],
  ['paragraphs', 'Paragraph'],
  ['segments', 'Segment'],
  ['gigs', 'Gig'],
  ['segmentRatings', 'SegmentRating'],
  ['sources', 'Source'],
  ['outlines', 'Outline'],
];
const KEY_COLUMNS = { segment_rating: ['gig_id', 'segment_id'] };
const stamp = (value) => (typeof value === 'string' ? new Date(value).toISOString().replace(/\.\d+Z$/, 'Z') : value);

/** One table, every page, ordered by its key so paging never skips or repeats a row. */
async function readAll(client, table, columns) {
  const rows = [];
  const keys = KEY_COLUMNS[table] ?? ['id'];
  for (let page = 0; page < MAX_PAGES; page++) {
    let query = client.from(table).select(columns.join(','));
    for (const key of keys) query = query.order(key, { ascending: true });
    const { data, error } = await query.range(page * PAGE, page * PAGE + PAGE - 1);
    if (error || !Array.isArray(data)) return null;
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
  return null;
}

/** snake_case row to the contract's camelCase, with timestamps in the contract's whole-second Z form. */
function toShape(fields, raw) {
  const row = {};
  for (const field of fields) {
    const value = raw[toSnake(field)];
    row[field] = field === 'createdAt' ? stamp(value) : value;
  }
  return row;
}

/** The export order the screens expect: talks and outlines oldest first, a version's paragraphs by index, its segments by their first paragraph. */
function ordered(data) {
  const by = (...keys) => (a, b) => {
    for (const k of keys) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1;
    return 0;
  };
  data.talks.sort(by('createdAt', 'id'));
  const talkRank = new Map(data.talks.map((t, i) => [t.id, i]));
  data.versions.sort((a, b) => (talkRank.get(a.talkId) ?? 0) - (talkRank.get(b.talkId) ?? 0) || a.number - b.number);
  const versionRank = new Map(data.versions.map((v, i) => [v.id, i]));
  data.paragraphs.sort((a, b) => (versionRank.get(a.versionId) ?? 0) - (versionRank.get(b.versionId) ?? 0) || a.index - b.index);
  const paragraphIndex = new Map(data.paragraphs.map((p) => [p.id, p.index]));
  data.segments.sort((a, b) => (versionRank.get(a.versionId) ?? 0) - (versionRank.get(b.versionId) ?? 0) || (paragraphIndex.get(a.paragraphIds[0]) ?? 0) - (paragraphIndex.get(b.paragraphIds[0]) ?? 0));
  data.gigs.sort(by('date', 'id'));
  data.outlines.sort(by('createdAt', 'id'));
  return data;
}

/**
 * @param {{id: string, name: string}} speaker
 * @param {{from: (table: string) => any}} client a speaker client (their own JWT), never service_role
 * @param {() => Date} [clock]
 * @returns {Promise<{ok: true, data: any} | {ok: false, codes: string[]}>}
 */
export async function loadOwnExport(speaker, client, clock = () => new Date()) {
  const data = {
    schemaVersion: 1,
    exportedAt: stamp(clock().toISOString()),
    owner: { id: speaker.id, displayName: speaker.name },
  };
  const results = await Promise.all(
    LISTS.map(async ([key, shape]) => {
      const { table, fields } = TABLE_SHAPES[shape];
      const rows = await readAll(client, table, fields.map(toSnake));
      return [key, table, rows === null ? null : rows.map((raw) => toShape(fields, raw))];
    }),
  );
  const missing = results.filter(([, , rows]) => rows === null).map(([, table]) => `LOAD_${table}`);
  if (missing.length > 0) {
    const codes = missing;
    console.info(`own-data result=failed codes=${codes.join(',')}`);
    return { ok: false, codes };
  }
  for (const [key, , rows] of results) data[key] = rows;
  ordered(data);
  const codes = [...new Set(validateExportFile(data).problems.filter((p) => p.severity === 'error').map((p) => p.code))];
  if (codes.length > 0) {
    console.info(`own-data result=invalid codes=${codes.join(',')}`);
    return { ok: false, codes };
  }
  return { ok: true, data };
}
