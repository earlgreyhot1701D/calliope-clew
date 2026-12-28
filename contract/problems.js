// Job: Collect validation problems, each with a path, a code and an error or warning severity.

/**
 * @typedef {{ path: string, code: string, message: string, severity: 'error' | 'warning' }} Problem
 */

export function createProblems() {
  /** @type {Problem[]} */
  const list = [];
  return {
    list,
    error(path, code, message) {
      list.push({ path, code, message, severity: 'error' });
    },
    warn(path, code, message) {
      list.push({ path, code, message, severity: 'warning' });
    },
    errors() {
      return list.filter((p) => p.severity === 'error');
    },
    warnings() {
      return list.filter((p) => p.severity === 'warning');
    },
    ok() {
      return !list.some((p) => p.severity === 'error');
    },
  };
}
