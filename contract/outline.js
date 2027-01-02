// Job: Validate one saved Outline (invite, picks with a why, up to three gaps, total minutes) without throwing.
import { checkDate, checkInt, checkShape, checkString, checkTimestamp, isObject } from './check.js';
import { validateInvite } from './invite.js';
import { LIMITS } from './limits.js';

const FIELDS = ['id', 'invite', 'picks', 'gaps', 'totalMinutes', 'createdAt', 'eventDate'];
// Block 6: the date of the event the outline was built for (absent or null when unknown).
const OPTIONAL = ['eventDate'];

/** @param {{ talkIds?: Set<string> }} [ctx] the invite is checked as a saved invite (a deleted talk is a warning) */
export function validateOutline(value, problems, path = 'outline', ctx = {}) {
  if (!checkShape(value, problems, path, FIELDS, FIELDS.filter((f) => !OPTIONAL.includes(f)))) return;
  checkString(value.id, problems, `${path}.id`, { max: LIMITS.id });
  validateInvite(value.invite, problems, `${path}.invite`, { ...ctx, saved: true });

  if (!Array.isArray(value.picks)) {
    problems.error(`${path}.picks`, 'NOT_LIST', 'must be a list');
  } else {
    const seen = new Set();
    value.picks.forEach((pick, i) => {
      const at = `${path}.picks[${i}]`;
      if (!checkShape(pick, problems, at, ['segmentId', 'why'], ['segmentId', 'why'])) return;
      if (checkString(pick.segmentId, problems, `${at}.segmentId`, { max: LIMITS.id })) {
        if (seen.has(pick.segmentId)) problems.error(`${at}.segmentId`, 'DUPLICATE_PICK', 'is picked twice');
        seen.add(pick.segmentId);
      }
      checkString(pick.why, problems, `${at}.why`, { max: LIMITS.why });
    });
  }

  if (!Array.isArray(value.gaps)) {
    problems.error(`${path}.gaps`, 'NOT_LIST', 'must be a list');
  } else {
    if (value.gaps.length > LIMITS.gapsMax) {
      problems.error(`${path}.gaps`, 'TOO_MANY_GAPS', `must have at most ${LIMITS.gapsMax} gaps`);
    }
    value.gaps.forEach((gap, i) => {
      const at = `${path}.gaps[${i}]`;
      if (!isObject(gap)) {
        problems.error(at, 'NOT_OBJECT', 'must be an object with a topic');
        return;
      }
      if (!checkShape(gap, problems, at, ['topic'], ['topic'])) return;
      checkString(gap.topic, problems, `${at}.topic`, { max: LIMITS.gapTopic });
    });
  }

  checkInt(value.totalMinutes, problems, `${path}.totalMinutes`, { min: 0 });
  checkTimestamp(value.createdAt, problems, `${path}.createdAt`);
  if (value.eventDate !== undefined && value.eventDate !== null) checkDate(value.eventDate, problems, `${path}.eventDate`);
}
