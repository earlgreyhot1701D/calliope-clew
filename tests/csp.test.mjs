// Job: Guard the Content-Security-Policy: every directive present, the backend's origin only in connect-src, and next.config.ts sending it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cspHeader } from '../lib/csp.js';
const directives = (value) => Object.fromEntries(value.split('; ').map((d) => [d.split(' ')[0], d.split(' ').slice(1).join(' ')]));
test('the backend origin goes in connect-src and nowhere else; a path is dropped', () => {
  const d = directives(cspHeader('https://source-upload-3d872f--calliope-clew.backend.amplify.app/rest/v1'));
  assert.equal(d['connect-src'], "'self' https://source-upload-3d872f--calliope-clew.backend.amplify.app");
  for (const [name, value] of Object.entries(d)) if (name !== 'connect-src') assert.equal(value.includes('backend.amplify.app'), false, name);
});
test('with no or a bad backend URL, connect-src is self alone', () => {
  assert.equal(directives(cspHeader(undefined))['connect-src'], "'self'");
  assert.equal(directives(cspHeader('not a url'))['connect-src'], "'self'");
});
test('every directive is set as designed', () => {
  assert.deepEqual(directives(cspHeader('http://localhost:3001')), {
    'default-src': "'self'",
    'script-src': "'self' 'unsafe-inline'",
    'style-src': "'self' 'unsafe-inline'",
    'img-src': "'self' data: blob:",
    'font-src': "'self' data:",
    'connect-src': "'self' http://localhost:3001",
    'frame-ancestors': "'none'",
    'base-uri': "'self'",
    'form-action': "'self'",
    'object-src': "'none'",
  });
});
test('next.config.ts sends it on every path and keeps the AGENTS.md settings', () => {
  const config = readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8');
  assert.match(config, /key: "Content-Security-Policy", value: cspHeader\(process\.env\.AMPLIFY_BACKEND_URL\)/);
  assert.match(config, /source: "\/:path\*"/);
  assert.match(config, /agentRules: false/);
  assert.match(config, /agentUpgrade: false/);
});
