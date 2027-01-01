// Job: Check the invite form's text values and turn them into an Invite, with a plain sentence for each error.
import { chars, LIMITS } from '../contract/limits.js';

export const TIME_OPTIONS = ['Morning', 'Afternoon', 'Evening', 'All day'];

/**
 * @param {{event: string, minutes: string, audience: string, timeOfDay: string, notes: string, onlyTalkId: string}} form values as typed; onlyTalkId is '' for "All my talks"
 * @param {{talkIds?: Set<string>}} [context]
 * @returns {{ok: boolean, invite: object | null, errors: Record<string, string>}}
 */
export function checkInvite(form, { talkIds } = {}) {
  const errors = {};
  const event = form.event.trim();
  if (event === '') errors.event = 'Add the event.';
  else if (chars(event) > LIMITS.inviteEvent) errors.event = `Keep the event to ${LIMITS.inviteEvent} characters.`;
  const typed = form.minutes.trim();
  const minutes = /^\d+$/.test(typed) ? Number(typed) : NaN;
  if (!Number.isInteger(minutes) || minutes < LIMITS.inviteMinutesMin || minutes > LIMITS.inviteMinutesMax) {
    errors.minutes = `Minutes are a whole number from ${LIMITS.inviteMinutesMin} to ${LIMITS.inviteMinutesMax}.`;
  }
  const audience = form.audience.trim();
  if (chars(audience) > LIMITS.inviteAudience) errors.audience = `Keep the audience to ${LIMITS.inviteAudience} characters.`;
  const timeOfDay = form.timeOfDay.trim();
  if (chars(timeOfDay) > LIMITS.inviteTimeOfDay) errors.timeOfDay = `Keep the time of day to ${LIMITS.inviteTimeOfDay} characters.`;
  const notes = form.notes.trim();
  if (chars(notes) > LIMITS.inviteNotes) errors.notes = `Keep this to ${LIMITS.inviteNotes} characters.`;
  if (form.onlyTalkId !== '' && talkIds && !talkIds.has(form.onlyTalkId)) errors.onlyTalkId = 'That talk is not in your memory.';
  if (Object.keys(errors).length > 0) return { ok: false, invite: null, errors };
  const invite = { event, minutes, audience, timeOfDay, notes };
  if (form.onlyTalkId !== '') invite.onlyTalkId = form.onlyTalkId;
  return { ok: true, invite, errors };
}
