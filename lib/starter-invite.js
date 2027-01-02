// Job: The invite a signed-in speaker's Build screen opens on: their newest saved outline's invite, or a plain starter.
export const STARTER_INVITE = Object.freeze({ event: 'My next talk', minutes: 20, audience: 'My audience', timeOfDay: 'Morning', notes: '' });

/** @param {{outlines: Array<{invite: any, createdAt: string}>}} data */
export function inviteFor(data) {
  const newest = [...data.outlines].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))[0];
  return newest ? newest.invite : { ...STARTER_INVITE };
}
