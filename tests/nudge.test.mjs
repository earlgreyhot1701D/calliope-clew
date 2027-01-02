// Job: Guard the return nudge rule: a passed event date, no linked gig, not dismissed, earliest first.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nudgeFor } from '../lib/nudge.js';
const out = (id, eventDate) => ({ id, eventDate });
const data = (outlines, gigs = []) => ({ outlines, gigs });
test('an event before today nudges; today, later, or no date does not', () => {
  assert.equal(nudgeFor(data([out('a', '2026-12-05')]), [], '2026-12-06')?.id, 'a');
  assert.equal(nudgeFor(data([out('a', '2026-12-05')]), [], '2026-12-05'), null);
  assert.equal(nudgeFor(data([out('a', '2026-12-05')]), [], '2026-12-01'), null);
  assert.equal(nudgeFor(data([out('a', null), { id: 'b' }]), [], '2027-01-01'), null);
});
test('a gig linked to the outline ends it, and so does dismissing it', () => {
  assert.equal(nudgeFor(data([out('a', '2026-12-05')], [{ outlineId: 'a' }]), [], '2026-12-06'), null);
  assert.equal(nudgeFor(data([out('a', '2026-12-05')], [{ outlineId: null }, {}]), [], '2026-12-06')?.id, 'a');
  assert.equal(nudgeFor(data([out('a', '2026-12-05')]), ['a'], '2026-12-06'), null);
});
test('the earliest date comes first, and ties go by id', () => {
  const outlines = [out('c', '2026-12-09'), out('b', '2026-12-02'), out('a', '2026-12-02')];
  assert.equal(nudgeFor(data(outlines), [], '2026-12-31')?.id, 'a');
  assert.equal(nudgeFor(data(outlines), ['a'], '2026-12-31')?.id, 'b');
});
test("Dana's sample outline nudges the day after its event and not on it", () => {
  const dana = JSON.parse(readFileSync(new URL('../demo/dana-okafor.json', import.meta.url), 'utf8'));
  assert.equal(dana.outlines[0].eventDate, '2026-12-05');
  assert.equal(nudgeFor(dana, [], '2026-12-06')?.id, 'out-001');
  assert.equal(nudgeFor(dana, [], '2026-12-05'), null);
  assert.equal(nudgeFor(dana, ['out-001'], '2027-06-01'), null);
});