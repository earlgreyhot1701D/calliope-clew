// Job: Read the client's IP from the entry the hosting layer appended to x-forwarded-for, never the forgeable leftmost one.
const DEFAULT_FROM_RIGHT = 1;

/**
 * x-forwarded-for grows left to right: a client may send any value, and each proxy appends the address it saw.
 * So the trustworthy entry is counted from the right; CLIENT_IP_FROM_RIGHT says which (1 = the last one).
 * @param {{get: (name: string) => string | null}} headers
 * @param {Record<string, string | undefined>} [env]
 */
export function clientIp(headers, env = process.env) {
  const raw = headers.get('x-forwarded-for');
  const entries = raw ? raw.split(',').map((e) => e.trim()).filter(Boolean) : [];
  if (entries.length === 0) return 'unknown';
  const wanted = Number.parseInt(env.CLIENT_IP_FROM_RIGHT ?? '', 10);
  const fromRight = Number.isInteger(wanted) && wanted >= 1 ? wanted : DEFAULT_FROM_RIGHT;
  return entries[Math.max(0, entries.length - fromRight)] ?? 'unknown';
}
