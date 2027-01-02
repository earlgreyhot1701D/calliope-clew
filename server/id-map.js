// Job: Give every new row a fresh uuid, as the database needs, and rewrite each reference between the new rows to match.
import { randomUUID } from 'node:crypto';

/**
 * Maps the app's text ids (for example "par-ver-n1a2b3c4d-00") to new uuids. An id that is not new (an existing row the
 * speaker already owns, such as the segment a new one replaces) is kept as it is.
 * @param {string[]} newIds the ids of the rows being created
 * @param {() => string} [make]
 */
export function createIdMap(newIds, make = randomUUID) {
  const map = new Map(newIds.map((id) => [id, make()]));
  const to = (id) => map.get(id) ?? id;
  return { to, size: map.size };
}
