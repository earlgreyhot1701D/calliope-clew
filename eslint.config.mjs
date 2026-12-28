// Job: ESLint flat config with correctness and security rules only; no style or formatting rules.
import tseslint from 'typescript-eslint';

const BANNED = [
  {
    selector: "AssignmentExpression[left.property.name=/^(innerHTML|outerHTML)$/]",
    message: 'Use textContent, never innerHTML or outerHTML (security steering).',
  },
  {
    selector: "AssignmentExpression[left.property.value=/^(innerHTML|outerHTML)$/]",
    message: 'Use textContent, never innerHTML or outerHTML (security steering).',
  },
  {
    selector: "CallExpression[callee.property.name='insertAdjacentHTML']",
    message: 'Use textContent or DOM nodes, never insertAdjacentHTML (security steering).',
  },
  {
    selector: "CallExpression[callee.object.name='document'][callee.property.name=/^(write|writeln)$/]",
    message: 'Never use document.write (security steering).',
  },
  {
    selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
    message: 'Never use dangerouslySetInnerHTML (security steering).',
  },
  // no-implied-eval only sees setTimeout when ESLint knows it is a global; we list no globals, so ban string timers here.
  {
    selector: "CallExpression[callee.name=/^(setTimeout|setInterval)$/][arguments.0.type=/^(Literal|TemplateLiteral)$/]",
    message: 'Never pass a string to setTimeout or setInterval (security steering: no string timers).',
  },
  {
    selector: "CallExpression[callee.property.name=/^(setTimeout|setInterval)$/][arguments.0.type=/^(Literal|TemplateLiteral)$/]",
    message: 'Never pass a string to setTimeout or setInterval (security steering: no string timers).',
  },
];

export default [
  { ignores: ['node_modules/**', '.next/**', '.amplify/**', '.secrets/**', 'design/**', 'next-env.d.ts'] },
  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'no-dupe-keys': 'error',
      'no-duplicate-case': 'error',
      'no-unreachable': 'error',
      'no-unsafe-finally': 'error',
      'no-unsafe-negation': 'error',
      'no-unsafe-optional-chaining': 'error',
      'no-sparse-arrays': 'error',
      'no-self-assign': 'error',
      'no-self-compare': 'error',
      'no-const-assign': 'error',
      'no-func-assign': 'error',
      'no-import-assign': 'error',
      'no-loss-of-precision': 'error',
      'no-setter-return': 'error',
      'no-cond-assign': 'error',
      'no-empty-character-class': 'error',
      'no-invalid-regexp': 'error',
      'no-misleading-character-class': 'error',
      'getter-return': 'error',
      'require-yield': 'error',
      'use-isnan': 'error',
      'valid-typeof': 'error',
      'no-restricted-syntax': ['error', ...BANNED],
    },
  },
];
