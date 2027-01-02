// Job: The sign-in and sign-up form rules and the plain sentence for every answer the backend can give; never a raw code.
import { chars } from '../contract/limits.js';

export const NAME_MAX = 60;
export const PASSWORD_MIN = 8;

/**
 * @param {{email: string, password: string, name: string}} form
 * @param {'signin' | 'signup'} kind
 * @returns {Record<string, string>} one plain sentence per field with a problem
 */
export function checkSignInForm(form, kind) {
  const errors = {};
  const email = form.email.trim();
  if (email === '') errors.email = 'Add your email.';
  else if (!/^[^\s@]+@[^\s@]+$/.test(email)) errors.email = 'That email is missing an @ or a domain.';
  if (form.password === '') errors.password = 'Add your password.';
  else if (kind === 'signup' && form.password.length < PASSWORD_MIN) errors.password = `Use at least ${PASSWORD_MIN} characters.`;
  if (kind === 'signup') {
    const name = form.name.trim();
    if (name === '') errors.name = 'Add the name you speak under.';
    else if (chars(name) > NAME_MAX) errors.name = `Keep the name to ${NAME_MAX} characters.`;
  }
  return errors;
}

const SENTENCES = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'An account already uses that email. Sign in instead.',
  USER_ALREADY_EXISTS: 'An account already uses that email. Sign in instead.',
  PASSWORD_TOO_SHORT: `Use at least ${PASSWORD_MIN} characters.`,
  over_request_rate_limit: 'Too many tries. Wait a minute and try again.',
};

/** The sentence for an SDK error. Unreachable (status 0) and anything unknown get their own plain lines. */
export function signInMessage(error) {
  if (!error) return null;
  if (error.status === 0) return "We can't reach the server. Check your connection.";
  return SENTENCES[error.code] ?? "That didn't work. Try again in a moment.";
}
