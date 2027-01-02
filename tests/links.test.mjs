// Job: Guard the source citation links: only real https links become links, everything else stays plain text.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { splitLinks } from '../lib/links.js';
const hrefs = (s) => splitLinks(s).filter((p) => p.href).map((p) => p.href);
const joined = (s) => splitLinks(s).map((p) => p.text).join('');
test('an https link becomes a link and the text around it stays', () => {
  assert.deepEqual(splitLinks('See https://example.org/a for more'), [
    { text: 'See ' },
    { text: 'https://example.org/a', href: 'https://example.org/a' },
    { text: ' for more' },
  ]);
});
test('trailing punctuation stays text; the scheme may be uppercase; several links work', () => {
  assert.deepEqual(splitLinks('(HTTPS://a.org/x), and https://b.org/y.'), [
    { text: '(' },
    { text: 'HTTPS://a.org/x', href: 'https://a.org/x' },
    { text: '), and ' },
    { text: 'https://b.org/y', href: 'https://b.org/y' },
    { text: '.' },
  ]);
});
test('no other scheme or shape becomes a link', () => {
  for (const bad of ['http://a.org', ['java', 'script:alert(1)'].join(''), 'data:text/html,hi', 'file:///etc/passwd', 'mailto:a@b.org', '//a.org/x', 'https:/a.org', 'https://', 'https://\u0007a.org']) {
    assert.deepEqual(hrefs(bad), [], bad);
  }
});
test('the pieces always join back to the input', () => {
  for (const s of ['', 'plain', 'a https://x.org b http://y.org c', 'https://x.org/a)).']) assert.equal(joined(s), s);
});