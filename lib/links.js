// Job: Split a citation into plain text pieces and https link pieces; nothing else ever becomes a link.
const CANDIDATE = /https:\/\/\S+/gi;
const TRAILING = /[.,;:!?)\]}'"]+$/;
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
function asLink(candidate) {
  if (CONTROL.test(candidate)) return null;
  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' && url.hostname !== '' ? url.href : null;
  } catch {
    return null;
  }
}
/**
 * @param {string} text
 * @returns {Array<{text: string, href?: string}>} pieces in order; joining every text gives back the input
 */
export function splitLinks(text) {
  const pieces = [];
  const push = (piece) => {
    const last = pieces[pieces.length - 1];
    if (!piece.href && last && !last.href) last.text += piece.text;
    else if (piece.text !== '') pieces.push(piece);
  };
  let at = 0;
  for (const match of text.matchAll(CANDIDATE)) {
    const trimmed = match[0].replace(TRAILING, '');
    const href = asLink(trimmed);
    push({ text: text.slice(at, match.index) });
    if (href) {
      push({ text: trimmed, href });
      push({ text: match[0].slice(trimmed.length) });
    } else {
      push({ text: match[0] });
    }
    at = match.index + match[0].length;
  }
  push({ text: text.slice(at) });
  return pieces;
}
