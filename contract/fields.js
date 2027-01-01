// Job: The one list of stored fields per shape, table names and database-only columns that tests compare with the SQL.

/** Shapes that are database tables: table name and stored field names (camelCase, as in the PRD G4). */
export const TABLE_SHAPES = Object.freeze({
  Talk: { table: 'talk', fields: ['id', 'ownerId', 'title', 'createdAt'] },
  Version: { table: 'version', fields: ['id', 'talkId', 'number', 'createdAt', 'sourceKind', 'sourceText'] },
  Paragraph: { table: 'paragraph', fields: ['id', 'versionId', 'index', 'text', 'origin'] },
  Segment: {
    table: 'segment',
    fields: ['id', 'versionId', 'title', 'paragraphIds', 'text', 'minutes', 'retired', 'replacesSegmentId'],
  },
  Gig: {
    table: 'gig',
    fields: ['id', 'talkId', 'versionId', 'venue', 'date', 'minutes', 'audience', 'rating', 'note', 'outlineId'],
  },
  SegmentRating: { table: 'segment_rating', fields: ['gigId', 'segmentId', 'rating'] },
  Source: { table: 'source', fields: ['id', 'segmentId', 'title', 'citation', 'checkedOn'] },
  Outline: { table: 'outline', fields: ['id', 'invite', 'picks', 'gaps', 'totalMinutes', 'createdAt', 'eventDate'] },
  UsageCounter: { table: 'usage_counter', fields: ['day', 'scope', 'count'] },
});

/** Columns that exist only in the database (not shape fields), per table. */
export const DB_ONLY_COLUMNS = Object.freeze({
  talk: [],
  version: ['owner_id'],
  paragraph: ['owner_id', 'created_at'],
  segment: ['owner_id', 'created_at'],
  gig: ['owner_id', 'created_at'],
  segment_rating: ['owner_id', 'created_at'],
  source: ['owner_id', 'created_at'],
  outline: ['owner_id'],
  usage_counter: [],
});

/** Shapes that are not tables. Invite is stored inside outline.invite (json), so it has no column. */
export const NON_TABLE_SHAPES = Object.freeze({
  Invite: {
    fields: ['event', 'minutes', 'audience', 'timeOfDay', 'notes', 'onlyTalkId'],
    storedAs: 'outline.invite (json)',
  },
  ExportFile: {
    fields: [
      'schemaVersion',
      'exportedAt',
      'owner',
      'talks',
      'versions',
      'paragraphs',
      'segments',
      'gigs',
      'segmentRatings',
      'sources',
      'outlines',
    ],
    storedAs: 'a downloaded file, never a table',
  },
});

/** camelCase field name to snake_case column name. */
export function toSnake(name) {
  return name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}
