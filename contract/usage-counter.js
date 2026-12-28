// Job: Validate one UsageCounter row (UTC day, scope key, count); server-only, never part of an export.
import { checkDate, checkInt, checkShape, checkString } from './check.js';
import { LIMITS } from './limits.js';

const FIELDS = ['day', 'scope', 'count'];

export function validateUsageCounter(value, problems, path = 'usageCounter') {
  if (!checkShape(value, problems, path, FIELDS, FIELDS)) return;
  checkDate(value.day, problems, `${path}.day`);
  checkString(value.scope, problems, `${path}.scope`, { max: LIMITS.scope });
  checkInt(value.count, problems, `${path}.count`, { min: 0 });
}
