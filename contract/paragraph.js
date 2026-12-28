// Job: Validate one Paragraph row (position, text and where it came from) without throwing.
import { checkInt, checkShape, checkString } from './check.js';
import { LIMITS } from './limits.js';

const FIELDS = ['id', 'versionId', 'index', 'text', 'origin'];
const ORIGIN = /^(draft|slide:[1-9][0-9]*)$/;

export function validateParagraph(value, problems, path = 'paragraph') {
  if (!checkShape(value, problems, path, FIELDS, FIELDS)) return;
  checkString(value.id, problems, `${path}.id`, { max: LIMITS.id });
  checkString(value.versionId, problems, `${path}.versionId`, { max: LIMITS.id });
  checkInt(value.index, problems, `${path}.index`, { min: 0 });
  checkString(value.text, problems, `${path}.text`, { max: LIMITS.text });
  if (typeof value.origin !== 'string' || !ORIGIN.test(value.origin)) {
    problems.error(`${path}.origin`, 'BAD_ORIGIN', 'must be "draft" or "slide:<n>" with n at least 1');
  }
}
