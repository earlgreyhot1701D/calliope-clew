// Job: Validate a whole ExportFile (version, owner, every row type and the cross-row references) without throwing.
import { checkShape, checkString, checkTimestamp, isObject } from './check.js';
import { NON_TABLE_SHAPES } from './fields.js';
import { validateGig } from './gig.js';
import { CURRENT_SCHEMA_VERSION, LIMITS } from './limits.js';
import { validateOutline } from './outline.js';
import { validateParagraph } from './paragraph.js';
import { createProblems } from './problems.js';
import { checkRefs } from './refs.js';
import { validateSegment } from './segment.js';
import { validateSegmentRating } from './segment-rating.js';
import { validateSource } from './source.js';
import { validateTalk } from './talk.js';
import { validateVersion } from './version.js';

const LISTS = [
  ['talks', validateTalk],
  ['versions', validateVersion],
  ['paragraphs', validateParagraph],
  ['segments', validateSegment],
  ['gigs', validateGig],
  ['segmentRatings', validateSegmentRating],
  ['sources', validateSource],
  ['outlines', validateOutline],
];

/**
 * @param {unknown} value
 * @returns {{ ok: boolean, schemaVersion: number | null, older: boolean, problems: import('./problems.js').Problem[] }}
 */
export function validateExportFile(value) {
  const problems = createProblems();
  const result = { ok: false, schemaVersion: null, older: false, problems: problems.list };
  const finish = () => {
    result.ok = problems.ok();
    return result;
  };

  if (!isObject(value)) {
    problems.error('export', 'NOT_OBJECT', 'must be an object');
    return finish();
  }
  if ('usageCounters' in value) {
    problems.error('export.usageCounters', 'NEVER_EXPORTED', 'usage counters are server-only and are never exported');
  }
  const { usageCounters: _ignored, ...rest } = value;

  const sv = rest.schemaVersion;
  if (!Number.isInteger(sv) || sv < 0) {
    problems.error('export.schemaVersion', 'BAD_SCHEMA_VERSION', 'must be a whole number, 1 or higher (0 is recognized as older)');
    return finish();
  }
  result.schemaVersion = sv;
  if (sv > CURRENT_SCHEMA_VERSION) {
    problems.error('export.schemaVersion', 'UNSUPPORTED_SCHEMA_VERSION', `version ${sv} is newer than this app understands (${CURRENT_SCHEMA_VERSION})`);
    return finish();
  }
  const older = sv < CURRENT_SCHEMA_VERSION;
  if (older) {
    result.older = true;
    problems.warn('export.schemaVersion', 'OLDER_SCHEMA', `version ${sv} is older than ${CURRENT_SCHEMA_VERSION}; read as far as it goes`);
  }

  const allowed = NON_TABLE_SHAPES.ExportFile.fields;
  const required = allowed.filter((k) => !(older && k === 'sources'));
  if (!checkShape(rest, problems, 'export', allowed, required)) return finish();

  checkTimestamp(rest.exportedAt, problems, 'export.exportedAt');
  if (isObject(rest.owner)) {
    checkShape(rest.owner, problems, 'export.owner', ['id', 'displayName'], older ? ['id'] : ['id', 'displayName']);
    checkString(rest.owner.id, problems, 'export.owner.id', { max: LIMITS.id });
    if ('displayName' in rest.owner) checkString(rest.owner.displayName, problems, 'export.owner.displayName', { max: LIMITS.displayName });
  } else {
    problems.error('export.owner', 'NOT_OBJECT', 'must be an object with an id and a display name');
  }

  const talkIds = new Set(Array.isArray(rest.talks) ? rest.talks.filter(isObject).map((t) => t.id).filter((id) => typeof id === 'string') : []);
  for (const [key, validate] of LISTS) {
    if (!(key in rest)) continue;
    if (!Array.isArray(rest[key])) {
      problems.error(`export.${key}`, 'NOT_LIST', 'must be a list');
      continue;
    }
    rest[key].forEach((row, i) => validate(row, problems, `${key}[${i}]`, key === 'outlines' ? { talkIds } : undefined));
  }

  checkRefs(rest, problems);
  return finish();
}
