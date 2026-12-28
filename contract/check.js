// Job: Small shared checks for objects, strings, numbers, dates and unknown keys used by every validator.
import { chars } from './limits.js';

export function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Check a value is an object with only known keys and all required keys. Returns false when it is not an object. */
export function checkShape(value, problems, path, allowed, required) {
  if (!isObject(value)) {
    problems.error(path, 'NOT_OBJECT', 'must be an object');
    return false;
  }
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) problems.error(`${path}.${key}`, 'UNKNOWN_FIELD', 'is not a known field');
  }
  for (const key of required) {
    if (!(key in value)) problems.error(`${path}.${key}`, 'MISSING_FIELD', 'is required');
  }
  return true;
}

/** @returns {boolean} true when the string is valid */
export function checkString(value, problems, path, { min = 1, max } = {}) {
  if (typeof value !== 'string') {
    problems.error(path, 'NOT_STRING', 'must be a string');
    return false;
  }
  const n = chars(value);
  if (n < min) {
    problems.error(path, 'TOO_SHORT', min === 1 ? 'must not be empty' : `must be at least ${min} characters`);
    return false;
  }
  if (max !== undefined && n > max) {
    problems.error(path, 'TOO_LONG', `must be at most ${max} characters (has ${n})`);
    return false;
  }
  return true;
}

/** @returns {boolean} true when the value is an integer in range (or null when nullable) */
export function checkInt(value, problems, path, { min, max, nullable = false } = {}) {
  if (value === null && nullable) return true;
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    problems.error(path, 'NOT_INTEGER', nullable ? 'must be a whole number or null' : 'must be a whole number');
    return false;
  }
  if (min !== undefined && value < min) {
    problems.error(path, 'TOO_SMALL', `must be at least ${min}`);
    return false;
  }
  if (max !== undefined && value > max) {
    problems.error(path, 'TOO_LARGE', `must be at most ${max}`);
    return false;
  }
  return true;
}

export function checkBool(value, problems, path) {
  if (typeof value !== 'boolean') {
    problems.error(path, 'NOT_BOOLEAN', 'must be true or false');
    return false;
  }
  return true;
}

export function checkEnum(value, problems, path, allowed) {
  if (!allowed.includes(value)) {
    problems.error(path, 'NOT_ALLOWED', `must be one of: ${allowed.join(', ')}`);
    return false;
  }
  return true;
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function checkDate(value, problems, path) {
  if (typeof value !== 'string') {
    problems.error(path, 'NOT_STRING', 'must be a date string YYYY-MM-DD');
    return false;
  }
  const m = DATE.exec(value);
  if (!m) {
    problems.error(path, 'BAD_DATE', 'must look like YYYY-MM-DD');
    return false;
  }
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) {
    problems.error(path, 'BAD_DATE', 'is not a real calendar date');
    return false;
  }
  return true;
}

const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

export function checkTimestamp(value, problems, path) {
  if (typeof value !== 'string' || !TIMESTAMP.test(value) || Number.isNaN(Date.parse(value))) {
    problems.error(path, 'BAD_TIMESTAMP', 'must be an ISO 8601 UTC time like 2026-11-12T09:00:00Z');
    return false;
  }
  return true;
}
