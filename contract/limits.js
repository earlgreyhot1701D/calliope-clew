// Job: Every numeric cap in the data contract, plus a counter that measures text in code points like Postgres.

export const CURRENT_SCHEMA_VERSION = 1;

export const LIMITS = Object.freeze({
  id: 64,
  title: 60,
  displayName: 60,
  text: 100000,
  sourceText: 100000,
  versionNumberMin: 1,
  segmentMinutesMin: 1,
  gigMinutesMin: 1,
  gigMinutesMax: 240,
  venue: 60,
  gigAudience: 60,
  gigNote: 280,
  citation: 280,
  ratingMin: 1,
  ratingMax: 5,
  inviteEvent: 80,
  inviteAudience: 60,
  inviteTimeOfDay: 30,
  inviteNotes: 1000,
  inviteMinutesMin: 5,
  inviteMinutesMax: 120,
  why: 120,
  gapTopic: 60,
  gapsMax: 3,
  scope: 128,
});

/** Count characters the way Postgres char_length does (code points, not UTF-16 units). */
export function chars(value) {
  return Array.from(String(value)).length;
}
