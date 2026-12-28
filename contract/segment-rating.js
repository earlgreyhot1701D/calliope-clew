// Job: Validate one SegmentRating row; a row means the segment was used at the gig, and the rating may be null.
import { checkInt, checkShape, checkString } from './check.js';
import { LIMITS } from './limits.js';

const FIELDS = ['gigId', 'segmentId', 'rating'];

export function validateSegmentRating(value, problems, path = 'segmentRating') {
  if (!checkShape(value, problems, path, FIELDS, FIELDS)) return;
  checkString(value.gigId, problems, `${path}.gigId`, { max: LIMITS.id });
  checkString(value.segmentId, problems, `${path}.segmentId`, { max: LIMITS.id });
  checkInt(value.rating, problems, `${path}.rating`, {
    min: LIMITS.ratingMin,
    max: LIMITS.ratingMax,
    nullable: true,
  });
}
