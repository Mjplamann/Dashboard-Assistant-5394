import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

// Flat config: an array of config objects. `extends` is not supported here, so
// shared configs are spread in directly.
export default [
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  {
    // Build/maintenance scripts run in Node, not the browser.
    files: ['scripts/**/*.{js,mjs}', '*.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.node,
    },
  },
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // React Compiler bailout advisories. This project does not run the
      // compiler, so a skipped optimization has no runtime effect — these are
      // worth seeing but should not fail the lint.
      'react-hooks/preserve-manual-memoization': 'warn',
    },
  },
];
