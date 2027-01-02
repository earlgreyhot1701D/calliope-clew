// Job: Guard the client IP for the rate limit: the entry the hosting layer appended counts, and a forged leftmost entry never does.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clientIp } from '../server/client-ip.js';
const headers = (xff) => ({ get: (name) => (name === 'x-forwarded-for' ? xff : null) });
test('the last entry counts by default, so a forged leftmost entry is ignored', () => {
  assert.equal(clientIp(headers('6.6.6.6, 198.51.100.7'), {}), '198.51.100.7');
  assert.equal(clientIp(headers('198.51.100.7'), {}), '198.51.100.7');
});
test('CLIENT_IP_FROM_RIGHT picks another hop, and bad values fall back to the last entry', () => {
  assert.equal(clientIp(headers('6.6.6.6, 198.51.100.7, 10.0.0.1'), { CLIENT_IP_FROM_RIGHT: '2' }), '198.51.100.7');
  assert.equal(clientIp(headers('6.6.6.6, 198.51.100.7'), { CLIENT_IP_FROM_RIGHT: '0' }), '198.51.100.7');
  assert.equal(clientIp(headers('6.6.6.6, 198.51.100.7'), { CLIENT_IP_FROM_RIGHT: 'x' }), '198.51.100.7');
  assert.equal(clientIp(headers('198.51.100.7'), { CLIENT_IP_FROM_RIGHT: '5' }), '198.51.100.7');
});
test('an empty or missing header is one shared "unknown" key', () => {
  assert.equal(clientIp(headers(null), {}), 'unknown');
  assert.equal(clientIp(headers(' , '), {}), 'unknown');
});