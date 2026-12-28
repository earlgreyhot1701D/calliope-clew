// Job: Validate one Source row (title, citation and the date it was checked) without throwing.
import { checkDate, checkShape, checkString } from './check.js';
import { LIMITS } from './limits.js';

const FIELDS = ['id', 'segmentId', 'title', 'citation', 'checkedOn'];

export function validateSource(value, problems, path = 'source') {
  if (!checkShape(value, problems, path, FIELDS, FIELDS)) return;
  checkString(value.id, problems, `${path}.id`, { max: LIMITS.id });
  checkString(value.segmentId, problems, `${path}.segmentId`, { max: LIMITS.id });
  checkString(value.title, problems, `${path}.title`, { max: LIMITS.title });
  checkString(value.citation, problems, `${path}.citation`, { max: LIMITS.citation });
  checkDate(value.checkedOn, problems, `${path}.checkedOn`);
}
