// Job: A temporary in-process counter that stops live model calls after a fixed number; Block 7's guard replaces it.
/** @param {number} limit */
export function createCap(limit) {
  let taken = 0;
  return {
    /** Take one call. Returns false once the limit is reached. */
    tryTake() {
      if (taken >= limit) return false;
      taken += 1;
      return true;
    },
    taken: () => taken,
  };
}

// The count restarts with the process, so the ledger in docs/COSTS.md is the real count.
export const liveCap = createCap(20);
