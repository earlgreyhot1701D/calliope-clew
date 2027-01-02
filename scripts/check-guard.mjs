// Job: Trip the session limit and the daily cap against the real usage_counter table on the local stack, with no model call.
import { takeModelCall } from '../server/guard.js';
import { takeFromDb } from '../server/guard-db.js';

const url = process.env.AMPLIFY_BACKEND_URL ?? '';
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url)) {
  console.error('check-guard runs only against the local stack (AMPLIFY_BACKEND_URL=http://localhost:<port>).');
  process.exit(1);
}
// A past day keeps today's counters untouched; the function prunes only rows older than the day it is given.
const now = new Date('2020-01-01T10:00:00Z');
const tag = Date.now().toString(36);
const call = (over) => takeModelCall({ ip: `192.0.2.${tag}`, session: `demo:${tag}`, now, env: {}, take: takeFromDb, ...over });
const lines = [];
let allowed = 0;
for (let i = 0; i < 16; i++) {
  const d = await call({});
  if (d.ok) allowed++;
  else lines.push(`call ${i + 1}: ${d.reason} ${d.kind}`);
}
lines.unshift(`session: ${allowed} allowed of 16`);
// The cap: a fresh IP and session, and a cap one above what the global row already holds for that day.
const probe = await call({ ip: `192.0.2.cap${tag}`, session: `demo:cap${tag}`, env: { DAILY_MODEL_CAP: '1000000' } });
lines.push(`probe: ${probe.ok ? 'allowed' : probe.reason}`);
const capped = await call({ ip: `192.0.2.cap2${tag}`, session: `demo:cap2${tag}`, env: { DAILY_MODEL_CAP: '1' } });
lines.push(`cap 1: ${capped.ok ? 'allowed' : `${capped.reason} ${capped.kind}`}`);
const ok = allowed === 15 && lines.includes('call 16: RATE session_hour') && capped.reason === 'CAP';
console.log(lines.join('\n'));
console.log(ok ? 'OK' : 'FAIL');
process.exitCode = ok ? 0 : 1;
