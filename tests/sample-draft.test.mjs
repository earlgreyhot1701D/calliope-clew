// Job: Guard Try the sample draft: the bundled text equals demo/small-pilots-draft.md, it reads as paragraphs, and loading it makes no request.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readDraft } from '../lib/ingest/draft.js';
import { SAMPLE_DRAFT, SAMPLE_TITLE } from '../lib/sample-draft.js';
test('the bundled draft is the demo file, byte for byte', () => {
  const file = readFileSync(new URL('../demo/small-pilots-draft.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(SAMPLE_DRAFT, file);
  assert.equal(SAMPLE_TITLE, 'Small Pilots, Big Wins');
});
test('it reads as a draft with paragraphs and headings, under the 100,000-character cap', () => {
  const result = readDraft(SAMPLE_DRAFT);
  assert.equal(result.ok, true);
  assert.ok(result.paragraphs.length > 5);
  assert.ok(SAMPLE_DRAFT.length < 100000);
});
test('loading it is a plain import: no fetch is made', async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => {
    calls += 1;
    return Promise.reject(new Error('no network'));
  };
  try {
    const mod = await import('../lib/sample-draft.js?again');
    readDraft(mod.SAMPLE_DRAFT);
  } finally {
    globalThis.fetch = original;
  }
  assert.equal(calls, 0);
});