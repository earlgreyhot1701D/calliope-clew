// Job: Validate one Version row (number, source kind, normalized source text) without throwing.
import { checkEnum, checkInt, checkShape, checkString, checkTimestamp } from './check.js';
import { LIMITS } from './limits.js';

const FIELDS = ['id', 'talkId', 'number', 'createdAt', 'sourceKind', 'sourceText'];

export const SOURCE_KINDS = ['pptx', 'draft', 'both'];

export function validateVersion(value, problems, path = 'version') {
  if (!checkShape(value, problems, path, FIELDS, FIELDS)) return;
  checkString(value.id, problems, `${path}.id`, { max: LIMITS.id });
  checkString(value.talkId, problems, `${path}.talkId`, { max: LIMITS.id });
  checkInt(value.number, problems, `${path}.number`, { min: LIMITS.versionNumberMin });
  checkTimestamp(value.createdAt, problems, `${path}.createdAt`);
  checkEnum(value.sourceKind, problems, `${path}.sourceKind`, SOURCE_KINDS);
  checkString(value.sourceText, problems, `${path}.sourceText`, { min: 0, max: LIMITS.sourceText });
}
