// Job: Build the Content-Security-Policy value: same origin everywhere, plus the backend's origin for connections; inline scripts allowed because Next needs them without nonces.
/**
 * @param {string | undefined} backendUrl the build's AMPLIFY_BACKEND_URL
 * @returns {string}
 */
export function cspHeader(backendUrl) {
  let backend = '';
  try {
    if (backendUrl) backend = new URL(backendUrl).origin;
  } catch {
    backend = '';
  }
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${backend ? ` ${backend}` : ''}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
}
