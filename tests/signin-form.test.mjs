// Job: Guard the sign-in form: each field problem has its sentence, and no backend answer ever shows a raw code.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkSignInForm, signInMessage } from '../lib/signin-form.js';
test('sign-in needs an email with an @ and a password; sign-up also needs a name and 8 characters', () => {
  assert.deepEqual(checkSignInForm({ email: '', password: '', name: '' }, 'signin'), { email: 'Add your email.', password: 'Add your password.' });
  assert.deepEqual(checkSignInForm({ email: 'dana.example.com', password: 'x', name: '' }, 'signin'), { email: 'That email is missing an @ or a domain.' });
  assert.deepEqual(checkSignInForm({ email: 'dana@example.com', password: 'short', name: 'Dana' }, 'signin'), {});
  assert.deepEqual(checkSignInForm({ email: 'dana@example.com', password: 'short', name: '' }, 'signup'), { password: 'Use at least 8 characters.', name: 'Add the name you speak under.' });
  assert.ok(checkSignInForm({ email: 'a@b.c', password: 'longenough', name: 'x'.repeat(61) }, 'signup').name);
  assert.deepEqual(checkSignInForm({ email: 'a@b.c', password: 'longenough', name: 'Dana' }, 'signup'), {});
});
test('every backend answer becomes a plain sentence, never its code', () => {
  assert.equal(signInMessage(null), null);
  assert.equal(signInMessage({ code: 'INVALID_EMAIL_OR_PASSWORD', status: 401 }), "That email and password don't match.");
  assert.equal(signInMessage({ code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL', status: 422 }), 'An account already uses that email. Sign in instead.');
  assert.equal(signInMessage({ code: 'over_request_rate_limit', status: 429 }), 'Too many tries. Wait a minute and try again.');
  assert.equal(signInMessage({ status: 0 }), "We can't reach the server. Check your connection.");
  for (const code of ['SOMETHING_NEW', 'INTERNAL_ERROR']) {
    const sentence = signInMessage({ code, status: 500 });
    assert.equal(sentence, "That didn't work. Try again in a moment.");
    assert.equal(sentence.includes(code), false);
  }
});