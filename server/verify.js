// Job: Check a model reply for the segment split against the labels that were sent, and fail on any violation.
import { chars } from '../contract/limits.js';

const MAX_REPLY = 1_000_000;
const TITLE_MAX = 60;
const ONE_GROUP_AT = 6;
const FENCE = /^```[A-Za-z0-9_-]*[ \t]*\r?\n([\s\S]*?)\r?\n?```$/;

const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const fail = (reason) => ({ ok: false, reason });
const onlyKeys = (value, keys) => Object.keys(value).every((k) => keys.includes(k)) && keys.every((k) => k in value);

/**
 * @param {unknown} rawText the model's reply text
 * @param {string[]} labels the paragraph labels that were sent, in order
 * @returns {{ok: true, groups: Array<{title: string, labels: string[]}>, fenceStripped: boolean} | {ok: false, reason: string}}
 */
export function verifySplit(rawText, labels) {
  try {
    if (typeof rawText !== 'string' || rawText.length > MAX_REPLY) return fail('NOT_JSON');
    if (!Array.isArray(labels) || labels.length === 0) return fail('BAD_SHAPE');
    let text = rawText.trim();
    let fenceStripped = false;
    const fenced = FENCE.exec(text);
    if (fenced) {
      text = fenced[1].trim();
      fenceStripped = true;
    }
    let reply;
    try {
      reply = JSON.parse(text);
    } catch {
      return fail('NOT_JSON');
    }
    if (!isPlain(reply) || !onlyKeys(reply, ['groups'])) return fail('BAD_SHAPE');
    const groups = reply.groups;
    if (!Array.isArray(groups) || groups.length === 0 || groups.length > labels.length) return fail('BAD_SHAPE');
    for (const group of groups) {
      if (!isPlain(group) || !onlyKeys(group, ['title', 'ids'])) return fail('BAD_SHAPE');
      if (!Array.isArray(group.ids) || group.ids.length === 0 || !group.ids.every((id) => typeof id === 'string')) return fail('BAD_SHAPE');
      if (typeof group.title !== 'string') return fail('BAD_TITLE');
      const title = group.title.trim();
      if (title === '' || chars(title) > TITLE_MAX) return fail('BAD_TITLE');
    }
    const known = new Set(labels);
    const replied = new Set(groups.flatMap((g) => g.ids));
    const seen = new Set();
    let next = 0;
    for (const group of groups) {
      for (const id of group.ids) {
        if (!known.has(id)) return fail('UNKNOWN_ID');
        if (seen.has(id)) return fail('DUPLICATE_ID');
        if (id !== labels[next]) {
          const at = labels.indexOf(id);
          return fail(labels.slice(next, at).every((skipped) => !replied.has(skipped)) ? 'SKIPPED_ID' : 'NOT_CONTIGUOUS');
        }
        seen.add(id);
        next += 1;
      }
    }
    if (next < labels.length) return fail('SKIPPED_ID');
    // PRD v0.13: one group for a talk of 6 or more paragraphs is not a split, so the deterministic split shows instead.
    if (groups.length === 1 && labels.length >= ONE_GROUP_AT) return fail('ONE_GROUP');
    return {
      ok: true,
      groups: groups.map((g) => ({ title: g.title.trim(), labels: [...g.ids] })),
      fenceStripped,
    };
  } catch {
    return fail('BAD_SHAPE');
  }
}
