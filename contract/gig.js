// Job: Validate one Gig row (where, when, how long, who, how it landed) without throwing.
import { checkDate, checkInt, checkShape, checkString } from './check.js';
import { LIMITS } from './limits.js';
const FIELDS = ['id', 'talkId', 'versionId', 'venue', 'date', 'minutes', 'audience', 'rating', 'note', 'outlineId'];
// PRD v0.12: a backfilled gig may leave these three empty (absent or null); when present they keep their limits.
const OPTIONAL = ['minutes', 'audience', 'rating', 'outlineId'];
const present = (v) => v !== undefined && v !== null;
export function validateGig(value, problems, path = 'gig') {
  if (!checkShape(value, problems, path, FIELDS, FIELDS.filter((f) => !OPTIONAL.includes(f)))) return;
  checkString(value.id, problems, `${path}.id`, { max: LIMITS.id });
  checkString(value.talkId, problems, `${path}.talkId`, { max: LIMITS.id });
  checkString(value.versionId, problems, `${path}.versionId`, { max: LIMITS.id });
  checkString(value.venue, problems, `${path}.venue`, { max: LIMITS.venue });
  checkDate(value.date, problems, `${path}.date`);
  if (present(value.minutes)) checkInt(value.minutes, problems, `${path}.minutes`, { min: LIMITS.gigMinutesMin, max: LIMITS.gigMinutesMax });
  if (present(value.audience)) checkString(value.audience, problems, `${path}.audience`, { max: LIMITS.gigAudience });
  if (present(value.rating)) checkInt(value.rating, problems, `${path}.rating`, { min: LIMITS.ratingMin, max: LIMITS.ratingMax });
  if (present(value.outlineId)) checkString(value.outlineId, problems, `${path}.outlineId`, { max: LIMITS.id });
  checkString(value.note, problems, `${path}.note`, { min: 0, max: LIMITS.gigNote });
}
