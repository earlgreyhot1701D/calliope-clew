// Job: Validate one Talk row (id, owner, title, created time) without throwing.
import { checkShape, checkString, checkTimestamp } from './check.js';
import { LIMITS } from './limits.js';

const FIELDS = ['id', 'ownerId', 'title', 'createdAt'];

export function validateTalk(value, problems, path = 'talk') {
  if (!checkShape(value, problems, path, FIELDS, FIELDS)) return;
  checkString(value.id, problems, `${path}.id`, { max: LIMITS.id });
  checkString(value.ownerId, problems, `${path}.ownerId`, { max: LIMITS.id });
  checkString(value.title, problems, `${path}.title`, { max: LIMITS.title });
  checkTimestamp(value.createdAt, problems, `${path}.createdAt`);
}
