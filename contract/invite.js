// Job: Validate an Invite (event, minutes, audience, time of day, notes, optional only-from-one-talk filter) without throwing.
import { checkInt, checkShape, checkString } from './check.js';
import { LIMITS } from './limits.js';

const FIELDS = ['event', 'minutes', 'audience', 'timeOfDay', 'notes', 'onlyTalkId'];
const REQUIRED = ['event', 'minutes', 'audience', 'timeOfDay', 'notes'];

/**
 * @param {unknown} value
 * @param {ReturnType<typeof import('./problems.js').createProblems>} problems
 * @param {string} path
 * @param {{ talkIds?: Set<string>, saved?: boolean }} [ctx]
 *   talkIds: the speaker's talk ids (needed when onlyTalkId is present).
 *   saved: true when the invite sits inside a saved outline, where a deleted talk is only a warning.
 */
export function validateInvite(value, problems, path = 'invite', ctx = {}) {
  if (!checkShape(value, problems, path, FIELDS, REQUIRED)) return;
  checkString(value.event, problems, `${path}.event`, { max: LIMITS.inviteEvent });
  checkInt(value.minutes, problems, `${path}.minutes`, {
    min: LIMITS.inviteMinutesMin,
    max: LIMITS.inviteMinutesMax,
  });
  checkString(value.audience, problems, `${path}.audience`, { min: 0, max: LIMITS.inviteAudience });
  checkString(value.timeOfDay, problems, `${path}.timeOfDay`, { min: 0, max: LIMITS.inviteTimeOfDay });
  checkString(value.notes, problems, `${path}.notes`, { min: 0, max: LIMITS.inviteNotes });
  if (!('onlyTalkId' in value)) return;
  const at = `${path}.onlyTalkId`;
  if (!checkString(value.onlyTalkId, problems, at, { max: LIMITS.id })) return;
  if (!(ctx.talkIds instanceof Set)) {
    problems.error(at, 'MISSING_CONTEXT', 'cannot be checked without the speaker\'s talk ids');
  } else if (!ctx.talkIds.has(value.onlyTalkId)) {
    if (ctx.saved) {
      problems.warn(at, 'OUTLINE_TALK_REMOVED', 'names a talk that no longer exists');
    } else {
      problems.error(at, 'UNKNOWN_ONLY_TALK', 'names a talk that does not exist');
    }
  }
}
