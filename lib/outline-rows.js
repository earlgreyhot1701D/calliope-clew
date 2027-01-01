// Job: Turn picks into outline rows by joining them to the candidates, and move or remove a row without touching minutes.
/**
 * A pick whose segment is not a candidate is dropped, never drawn.
 * @param {Array<{id: string, title: string, minutes: number, average: number | null}>} candidates
 * @param {Array<{segmentId: string, why: string}>} picks
 * @returns {Array<{segmentId: string, title: string, minutes: number, average: number | null, why: string}>}
 */
export function rowsFrom(candidates, picks) {
  const byId = new Map(candidates.map((c) => [c.id, c]));
  const rows = [];
  for (const pick of picks) {
    const c = byId.get(pick.segmentId);
    if (c && !rows.some((r) => r.segmentId === c.id)) rows.push({ segmentId: c.id, title: c.title, minutes: c.minutes, average: c.average, why: pick.why });
  }
  return rows;
}

/** Swap a row with its neighbour (delta -1 up, +1 down). Out of range returns the rows as they were. */
export function moveRow(rows, index, delta) {
  const to = index + delta;
  if (index < 0 || index >= rows.length || to < 0 || to >= rows.length) return rows;
  const next = [...rows];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

export function removeRow(rows, index) {
  return rows.filter((_, i) => i !== index);
}
