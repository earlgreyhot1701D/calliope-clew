// Job: Join a draft and a deck into one version's paragraphs (draft first) with ids, source kind and source text.
import { chars, LIMITS } from '../../contract/limits.js';

/**
 * @param {{draft: Array<object> | null, deck: Array<object> | null, versionId: string}} input
 * @returns {{ok: true, sourceKind: 'pptx' | 'draft' | 'both', paragraphs: Array<{id: string, versionId: string, index: number, text: string, origin: string, kind: string}>, sourceText: string} | {ok: false, code: string}}
 */
export function combine({ draft, deck, versionId }) {
  const fromDraft = Array.isArray(draft) ? draft : [];
  const fromDeck = Array.isArray(deck) ? deck : [];
  const all = [...fromDraft, ...fromDeck];
  if (all.length === 0) return { ok: false, code: 'EMPTY' };
  const width = Math.max(2, String(all.length - 1).length);
  const paragraphs = all.map((p, index) => ({
    id: `par-${versionId}-${String(index).padStart(width, '0')}`,
    versionId,
    index,
    text: p.text,
    origin: p.origin,
    kind: p.kind,
  }));
  const sourceText = paragraphs.map((p) => p.text).join('\n\n');
  if (chars(sourceText) > LIMITS.sourceText) return { ok: false, code: 'TOO_LONG_COMBINED' };
  const sourceKind = fromDraft.length > 0 && fromDeck.length > 0 ? 'both' : fromDeck.length > 0 ? 'pptx' : 'draft';
  return { ok: true, sourceKind, paragraphs, sourceText };
}
