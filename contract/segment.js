// Job: Validate one Segment row (title, paragraph ids, joined text, minutes, retired flag) without throwing.
import { checkBool, checkInt, checkShape, checkString } from './check.js';
import { LIMITS } from './limits.js';

const FIELDS = ['id', 'versionId', 'title', 'paragraphIds', 'text', 'minutes', 'retired', 'replacesSegmentId'];
// Block 6: the older segment this one replaces (absent or null when none).
const OPTIONAL = ['replacesSegmentId'];

export function validateSegment(value, problems, path = 'segment') {
  if (!checkShape(value, problems, path, FIELDS, FIELDS.filter((f) => !OPTIONAL.includes(f)))) return;
  checkString(value.id, problems, `${path}.id`, { max: LIMITS.id });
  checkString(value.versionId, problems, `${path}.versionId`, { max: LIMITS.id });
  checkString(value.title, problems, `${path}.title`, { max: LIMITS.title });
  if (!Array.isArray(value.paragraphIds) || value.paragraphIds.length < 1) {
    problems.error(`${path}.paragraphIds`, 'NO_PARAGRAPHS', 'must be a non-empty list of paragraph ids');
  } else {
    value.paragraphIds.forEach((id, i) => checkString(id, problems, `${path}.paragraphIds[${i}]`, { max: LIMITS.id }));
  }
  checkString(value.text, problems, `${path}.text`, { max: LIMITS.text });
  checkInt(value.minutes, problems, `${path}.minutes`, { min: LIMITS.segmentMinutesMin });
  checkBool(value.retired, problems, `${path}.retired`);
  if (value.replacesSegmentId !== undefined && value.replacesSegmentId !== null) {
    checkString(value.replacesSegmentId, problems, `${path}.replacesSegmentId`, { max: LIMITS.id });
  }
}
