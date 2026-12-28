// Job: JSDoc type definitions for every data shape in PRD G4 (no runtime code).

/**
 * @typedef {{ id: string, ownerId: string, title: string, createdAt: string }} Talk
 * @typedef {{ id: string, talkId: string, number: number, createdAt: string, sourceKind: 'pptx' | 'draft' | 'both', sourceText: string }} Version
 * @typedef {{ id: string, versionId: string, index: number, text: string, origin: string }} Paragraph
 * @typedef {{ id: string, versionId: string, title: string, paragraphIds: string[], text: string, minutes: number, retired: boolean }} Segment
 * @typedef {{ id: string, talkId: string, versionId: string, venue: string, date: string, minutes: number, audience: string, rating: number, note: string }} Gig
 * @typedef {{ gigId: string, segmentId: string, rating: number | null }} SegmentRating
 * @typedef {{ id: string, segmentId: string, title: string, citation: string, checkedOn: string }} Source
 * @typedef {{ event: string, minutes: number, audience: string, timeOfDay: string, notes: string, onlyTalkId?: string }} Invite
 * @typedef {{ segmentId: string, why: string }} Pick
 * @typedef {{ topic: string }} Gap
 * @typedef {{ id: string, invite: Invite, picks: Pick[], gaps: Gap[], totalMinutes: number, createdAt: string }} Outline
 * @typedef {{ day: string, scope: string, count: number }} UsageCounter
 * @typedef {{ id: string, displayName?: string }} Owner
 * @typedef {{
 *   schemaVersion: number, exportedAt: string, owner: Owner,
 *   talks: Talk[], versions: Version[], paragraphs: Paragraph[], segments: Segment[],
 *   gigs: Gig[], segmentRatings: SegmentRating[], sources?: Source[], outlines: Outline[]
 * }} ExportFile
 */

export {};
