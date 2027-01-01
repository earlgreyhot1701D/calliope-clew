// Job: A deterministic word-by-word diff of two texts (longest common subsequence), with a size guard. No model.
const CELL_LIMIT = 4_000_000;
const BREAK = '\n\n';

/** Words, with each blank-line break kept as its own token so paragraphs survive. */
export function tokenize(text) {
  const tokens = [];
  text.split(/\n{2,}/).forEach((paragraph, i) => {
    if (i > 0) tokens.push(BREAK);
    for (const word of paragraph.split(/\s+/)) if (word !== '') tokens.push(word);
  });
  return tokens;
}

const join = (tokens) => tokens.reduce((out, t) => (t === BREAK ? `${out.trimEnd()}${BREAK}` : out.endsWith(BREAK) || out === '' ? `${out}${t}` : `${out} ${t}`), '');

/**
 * @param {string} before
 * @param {string} after
 * @returns {{runs: Array<{op: 'keep' | 'add' | 'del', text: string}>, coarse: boolean}}
 */
export function diffWords(before, after) {
  const a = tokenize(before);
  const b = tokenize(after);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  const ops = a.slice(0, start).map((t) => ['keep', t]);
  let coarse = false;
  if (midA.length * midB.length > CELL_LIMIT) {
    coarse = true;
    midA.forEach((t) => ops.push(['del', t]));
    midB.forEach((t) => ops.push(['add', t]));
  } else {
    const n = midA.length;
    const m = midB.length;
    const w = m + 1;
    const table = new Uint16Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        table[i * w + j] = midA[i] === midB[j] ? table[(i + 1) * w + j + 1] + 1 : Math.max(table[(i + 1) * w + j], table[i * w + j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && midA[i] === midB[j]) {
        ops.push(['keep', midA[i]]);
        i++;
        j++;
      } else if (i < n && (j === m || table[(i + 1) * w + j] >= table[i * w + j + 1])) {
        ops.push(['del', midA[i]]);
        i++;
      } else {
        ops.push(['add', midB[j]]);
        j++;
      }
    }
  }
  a.slice(endA).forEach((t) => ops.push(['keep', t]));
  // Inside each changed stretch, removed words come first, then added words, so the output is stable.
  const ordered = [];
  for (let k = 0; k < ops.length; ) {
    if (ops[k][0] === 'keep') {
      ordered.push(ops[k++]);
      continue;
    }
    const block = [];
    while (k < ops.length && ops[k][0] !== 'keep') block.push(ops[k++]);
    ordered.push(...block.filter((o) => o[0] === 'del'), ...block.filter((o) => o[0] === 'add'));
  }
  const runs = [];
  for (const [op, token] of ordered) {
    const last = runs[runs.length - 1];
    if (last && last.op === op) last.tokens.push(token);
    else runs.push({ op, tokens: [token] });
  }
  return { runs: runs.map((r) => ({ op: r.op, text: join(r.tokens) })), coarse };
}
